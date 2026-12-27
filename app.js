(function (global) {
  "use strict";

  var Storage = global.VoicemailStorage;
  var AudioEngine = global.VoicemailAudio;

  var state = {
    messages: [],
    meta: null,
    lang: "en",
    activeTab: "contacts",
    recentsFilter: "all",
    contactSearchQuery: "",
    emergencyExpanded: false,
    expandedMessageId: null,
    playingMessageId: null,
    playbackRate: 1,
    activeContactId: null,
    editingContactId: null,
    pendingDeleteContactId: null,
    exportMessageId: null,
    notifTargetTab: "voicemail",
    notifMessageId: null,
    notifBannerTimerId: null,
    objectUrls: {}
  };

  var audioPlayer = new Audio();
  audioPlayer.preload = "auto";
  audioPlayer.volume = 1.0;
  audioPlayer.playsInline = true;

  var els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    [
      "statusTime", "dynamicIsland", "islandLabel", "metaThemeColor",
      "pushNotificationBanner", "pushNotifTapBtn", "pushNotifIcon", "pushNotifBadgeLabel",
      "pushNotifTitle", "pushNotifSub", "pushNotifCloseBtn",
      "mailboxQuotaPill", "mailboxQuotaText",
      "globalHeaderTitle",
      "langToggleBtn", "langOptEn", "langOptHi",
      "themeToggleBtn", "themeToggleIcon", "themeToggleLabel",
      "contactSearchInput", "contactsScrollBody", "alphaIndexBar", "emergencySection", "emergencyToggleBtn", "emergencyCountBadge", "emergencyChevron", "emergencyList",
      "dialpad-fab", "dialpad-popup", "dialpad-close",
      "dial-input", "dial-backspace", "dial-call-btn",
      "contactsList", "contactsEmpty", "emptyAddContactBtn",
      "recentsFilterBar", "recentsList", "recentsEmpty", "recentsEmptyTitle", "recentsEmptyDesc", "clearHistoryBtn",
      "voicemailList", "voicemailEmpty", "voicemailSubtitle", "clearReadBtn",
      "favoritesList", "favoritesEmpty", "favoritesBadge",
      "addUnwantedForm", "unwantedNameInput", "unwantedPhoneInput",
      "unwantedList", "unwantedEmpty", "unwantedCountLabel",
      "blockedLogsList", "blockedLogsEmpty", "blockedLogsCountLabel", "clearBlockedLogsBtn",
      "settingsBlockedSection", "blockedSectionToggleBtn", "blockedSectionBody", "blockedSectionCountPill", "blockedSectionChevron",
      "addBlockedForm", "blockedNameInput", "blockedPhoneInput",
      "blockedContactsCountLabel", "blockedContactsList", "blockedContactsEmpty",
      "settingsUnwantedSection", "unwantedSectionToggleBtn", "unwantedSectionBody", "unwantedSectionCountPill", "unwantedSectionChevron",
      "unreadBadge",
      "contactDetailSheet", "closeContactDetailBtn", "contactDetailCallBtn",
      "contactDetailAvatar", "contactDetailName", "contactDetailLabelBadge",
      "contactDetailPhone", "contactDetailEmail", "contactDetailNotes",
      "contactDetailActiveBadge", "contactDetailCountBadge", "contactDetailStatusBadge", "contactDetailStats",
      "contactDetailEditBtn", "contactDetailFavoriteBtn", "contactDetailUnwantedBtn", "contactDetailBlockBtn", "contactDetailDeleteBtn",
      "contactDetailList", "contactDetailEmpty",
      "contactFormModal", "contactFormTitle", "contactFormCancelBtn", "contactModalForm",
      "contactFormName", "contactFormPhone", "contactFormEmail", "contactFormLabel", "contactFormNotes", "contactFormEmergencyToggle", "contactFormEmergencyBtn",
      "contactFormBackBtn", "contactFormSubmitBtn",
      "confirmDeleteModal", "confirmDeleteText", "cancelDeleteBtn", "confirmDeleteBtn",
      "confirmClearHistoryModal", "cancelClearHistoryBtn", "confirmClearHistoryBtn",
      "exportModalOverlay", "exportMetaSummary", "closeExportModalBtn",
      "exportFilesBtn", "exportDriveBtn", "exportRecorderBtn", "exportHelperTip",
      "themeSelect", "autoBlockSpamToggle", "enableNotifBtn", "notifStatusDesc", "resetAllDataBtn",
      "iosToast"
    ].forEach(function (id) {
      els[id] = $(id);
    });
  }

  function formatDuration(totalSec) {
    var sec = Math.max(0, Math.round(totalSec || 0));
    var mins = Math.floor(sec / 60);
    var rem = sec % 60;
    return String(mins).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
  }

  var EMERGENCY_NAME_HI = {
    "112": "राष्ट्रीय आपातकाल (ऑल-इन-वन)",
    "100": "पुलिस",
    "101": "दमकल (अग्निशमन)",
    "102": "एम्बुलेंस",
    "108": "चिकित्सा आपातकाल / एम्बुलेंस",
    "1091": "महिला हेल्पलाइन",
    "181": "संकटग्रस्त महिला / घरेलू हिंसा",
    "1098": "चाइल्ड हेल्पलाइन",
    "1930": "साइबर अपराध हेल्पलाइन",
    "14567": "वरिष्ठ नागरिक हेल्पलाइन",
    "1915": "राष्ट्रीय उपभोक्ता हेल्पलाइन",
    "139": "रेलवे हेल्पलाइन / पूछताछ",
    "1033": "सड़क दुर्घटना / हाईवे आपातकाल",
    "1906": "एलपीजी गैस लीक आपातकाल",
    "1070": "आपदा प्रबंधन (राज्य)",
    "1077": "आपदा प्रबंधन (जिला)"
  };

  var I18N = {
    en: {
      appTitle: "Contacts",
      islandReady: "Ready",
      ariaLangToggle: "Switch language English or Hindi",
      titleLangToggle: "Switch language (EN / हिं)",
      ariaThemeToggle: "Switch Light or Dark theme",
      titleThemeToggle: "Switch Light / Dark theme",
      themeLight: "Light",
      themeDark: "Dark",
      notifBadgeLabel: "VOICEMAIL",
      notifNow: "Now",
      notifDefaultTitle: "New Voicemail • 00:00",
      notifDefaultSub: "Tap to open & listen",
      notifDismissAria: "Dismiss notification",

      tabContacts: "Contacts",
      tabRecents: "Recents",
      tabVoicemails: "Voice Notes",
      tabFavorites: "Favourites",
      tabSettings: "Settings",
      tabbarAria: "Phone App Tabs",

      contactsTitle: "Contacts",
      contactsSubtitle: "Active numbers, conversation counts & caller voicemails",
      searchPlaceholder: "Search contacts...",
      searchAria: "Search contacts",
      alphaAria: "Quick jump A to Z",
      jumpToAria: "Jump to {letter}",
      emergencyAria: "Emergency Helplines",
      emergencyTitle: "Emergency",
      builtInBadge: "Built-in",
      personalBadge: "Personal",
      contactsEmptyTitle: "No contacts yet",
      contactsEmptyDesc: "Tap Add Contact below or use the dialpad to call any number.",
      addContactBtn: "Add Contact",

      dialpadTitle: "Dial Pad",
      openDialpadAria: "Open dial pad",
      closeDialpadAria: "Close dial pad",
      dialPlaceholder: "Enter number...",
      backspaceAria: "Backspace",
      callBtn: "Call",
      editBtn: "Edit",
      editNameAria: "Edit {name}",
      callNameAria: "Call {name} {phone}",

      recentsTitle: "Recents",
      clearHistoryBtn: "Clear History",
      recentsSubtitle: "Complete incoming, outgoing, voicemail & blocked call history",
      filterHistoryAria: "Filter call history",
      filterAll: "All",
      filterMissed: "Missed",
      filterVoicemails: "Voice Notes",
      recentsEmptyAllTitle: "No recent calls",
      recentsEmptyAllDesc: "Incoming, outgoing, missed, and voicemail calls will appear here.",
      recentsEmptyFilterTitle: "No Matching Calls",
      recentsEmptyFilterDesc: "No calls recorded under this filter yet.",
      tapToSave: "Tap to Save",
      playChip: "▶ Play",
      playVmTitle: "Play recorded voice note",
      callOutgoing: "↗ Outgoing",
      callAnswered: "↙ Incoming (Answered)",
      callVoicemail: "🎙️ Voice Note Left",
      callBlockedSpam: "🛡️ Blocked (Spam)",
      callBlockedUnwanted: "🚫 Rejected (Unwanted)",
      callMissed: "↙ Missed",

      voicemailsTitle: "Voice Notes",
      markAllHeard: "Mark All Heard",
      voicemailsSubtitle: "Saved voice notes • Playback, favourites & export",
      quotaPillTitle: "Total recorded voice notes",
      quotaRecorded: "{total} / {max} Recorded",
      voicemailsEmptyTitle: "No voice notes",
      voicemailsEmptyDesc: "Saved voice notes will appear here for playback, favourites, or export.",
      sentShort: "sent",
      vmFallback: "Voice Note ({dur}) • Caller-only recording",
      seekVmAria: "Seek voice note",
      playAria: "Listen to voice note",
      pauseAria: "Pause voice note",
      moveSaveBtn: "Move / Save",
      callBackBtn: "Call Back",
      deleteBtn: "Delete",
      unstarAria: "Remove from Favourites",
      starAria: "Add to Favourites",

      favoritesTitle: "Favourites",
      favoritesSubtitle: "Starred voice notes saved for quick playback",
      favoritesEmptyTitle: "No favourites yet",
      favoritesEmptyDesc: "Tap the star icon on any voice note card to pin important messages here.",
      favouritedAria: "Favourited",

      settingsTitle: "Settings",
      settingsSubtitle: "Theme, spam shield, alerts & user guide",
      themeSettingTitle: "Theme",
      themeSettingDesc: "Switch between Light and Dark mode",
      themeOptLight: "Light",
      themeOptDark: "Dark",
      autoBlockTitle: "Auto-Block Detected Spam",
      autoBlockDesc: "Reject suspicious patterns & flagged spam automatically",
      blockedTitle: "Blocked",
      blockedDesc: "Full block (silently dropped) & auto-blocked spam log",
      blockFormTitle: "Block a Number (Full Block)",
      optionalNamePlaceholder: "Label / Name (optional)",
      phoneExamplePlaceholder: "Phone number (e.g. +91 98765 43210)",
      blockBtn: "Block",
      blockedEmpty: "No numbers on your Blocked list.",
      blockedLogTitle: "Blocked & Spam Call Log",
      clearBtn: "Clear",
      blockedLogsEmpty: "No blocked or spam calls logged yet.",
      unwantedTitle: "Unwanted",
      unwantedDesc: "Soft reject (\"User is busy\") logged as Missed Call",
      unwantedFormTitle: "Add to Unwanted List",
      unwantedPhonePlaceholder: "Phone number (e.g. +91 800-555-0199)",
      addBtn: "Add",
      unwantedNumbersTitle: "Unwanted Numbers",
      unwantedEmpty: "No numbers on your Unwanted list yet.",
      alertsTitle: "Device / Browser Alerts",
      notifUnsupportedDesc: "OS notifications unsupported in this browser (in-app banner active)",
      notifNaBtn: "N/A",
      notifGrantedDesc: "OS push alerts enabled for voice notes",
      notifEnabledBtn: "Enabled",
      notifDeniedDesc: "Blocked in browser settings (in-app banner still active)",
      notifBlockedBtn: "Blocked",
      notifDefaultDesc: "Tap Enable for OS alerts on voice notes",
      notifEnableBtn: "Enable",
      userGuideTitle: "User Guide",
      userGuideDesc: "Illustrated bilingual guide (English & हिन्दी)",
      resetAllBtn: "Reset All Voice Notes, Logs & Contacts",

      blockedCountPill: "{blocked} blocked • {logs} log",
      unwantedCountPill: "{count} unwanted",
      numSingular: "{n} number",
      numPlural: "{n} numbers",
      eventSingular: "{n} event",
      eventPlural: "{n} events",
      fullBlockSub: "{phone} • Full block (silently dropped)",
      unwantedSub: "{phone} • Busy announcement → Missed Call",
      unblockBtn: "Unblock",
      removeBtn: "Remove",
      spamBadge: "Spam Detected",
      blockedContactBadge: "Blocked",
      unwantedListBadge: "Unwanted",
      autoRejected: "Automatically rejected",

      contactProfileAria: "Contact Profile",
      backToContacts: "← Contacts",
      callChipBtn: "📞 Call",
      noVoicemails: "No voice notes",
      vmSingular: "{n} voice note",
      vmPlural: "{n} voice notes",
      statusBlocked: "Blocked",
      statusUnwanted: "Unwanted",
      statsLine: "{ans} answered • {miss} missed • {sent}/{max} voice notes sent",
      profileFavAdd: "☆ Add to Favourites",
      profileFavActive: "★ Remove from Favourites",
      profileEditBtn: "✏️ Edit",
      profileUnwantedAdd: "🔕 Unwanted",
      profileUnwantedRemove: "✓ Remove Unwanted",
      profileBlockAdd: "🚫 Block",
      profileBlockRemove: "✓ Unblock",
      profileDeleteBtn: "🗑️ Delete",
      contactNoNotesTitle: "No Voice Notes",
      contactNoNotesDesc: "This contact hasn't left any voice notes yet.",

      activeConvOne: "Active • {n} conversation",
      activeConvMany: "Active • {n} conversations",
      missedTimes: "Missed {n}x",
      firstTimeCaller: "First-time caller",

      labelPersonal: "Personal",
      labelWork: "Work",
      labelOther: "Other",
      labelEmergency: "Emergency",

      contactFormAria: "Contact Form",
      newContactTitle: "Add Contact",
      editContactTitle: "Edit Contact",
      contactFormMeta: "Saved locally to Contacts & Voice Notes",
      closeFormAria: "Close contact form",
      fullNamePlaceholder: "Full Name *",
      phoneReqPlaceholder: "Phone Number * (e.g. +91 98765 43210)",
      emailPlaceholder: "Email (optional)",
      labelField: "Label",
      notesPlaceholder: "Notes (optional)",
      emergencyBarAdd: "Add to Emergency",
      emergencyBarAdded: "✓ Added to Emergency",
      cancelBtn: "Cancel",
      saveContactBtn: "Save",
      saveChangesBtn: "Save",

      deleteModalTitle: "Delete Contact?",
      deleteConfirmMsg: "Delete \"{name}\" ({phone})? Existing voice notes left by this caller will be kept in Voice Notes.",
      deleteContactBtn: "Delete",

      clearHistoryModalTitle: "Clear Call History?",
      clearHistoryModalDesc: "Remove all entries from your Recents log? Saved contacts and recorded voice notes will stay intact.",

      exportModalTitle: "Move / Save To",
      closeExportAria: "Close export modal",
      exportFilesTitle: "Save to Files",
      exportFilesDesc: "Download audio file directly to device storage",
      exportDriveTitle: "Move to Google Drive",
      exportDriveDesc: "Share to Drive on mobile or download & open Drive on desktop",
      exportRecorderTitle: "Open in Default Recorder / Audio App",
      exportRecorderDesc: "Send via Android Share Sheet or open downloaded audio",

      justNow: "Just now",
      toastFavAdded: "Added to Favourites",
      toastFavRemoved: "Removed from Favourites",
      toastHistoryEmpty: "Call history is already empty.",
      toastAlreadyBlocked: "This contact is already Blocked.",
      toastBlocked: "Blocked {name}",
      toastUnblocked: "Unblocked {name}",
      toastAlreadyUnwanted: "This number is already on your Unwanted list.",
      toastUnwantedAdded: "Added {name} to Unwanted",
      toastUnwantedRemoved: "Removed {name} from Unwanted",
      toastTapPlayAgain: "Tap play again to listen to voice note.",
      toastAudioUnavailable: "Audio clip unavailable for this message.",
      toastTapAllowAudio: "Tap play again to allow audio playback.",
      toastSavedFile: "Saved {file}",
      tipSavedFile: "Saved \"{file}\" directly to your device Downloads / Files folder.",
      shareDriveTitle: "Save Voice Note to Google Drive",
      shareRecorderTitle: "Open Voice Note in Recorder / Audio App",
      shareText: "Voice note from {name} ({dur})",
      toastSharedDrive: "Shared voice note to Google Drive.",
      tipDriveDesktop: "Downloaded \"{file}\" and opened Google Drive in a new tab. Click '+ New → File upload' (or drag the downloaded file) to save it to Drive.",
      toastSharedAudioApp: "Sent voice note to selected audio app.",
      tipRecorderDesktop: "Desktop browsers restrict direct app handoff. Downloaded \"{file}\" — double-click it in your Downloads folder to open it in your default Recorder / Media Player app.",
      toastVmDeleted: "Voice note deleted ({count}/{max} stored)",
      toastNoValidNumber: "No valid phone number to call.",
      toastBlockedCallPrevent: "Contact is Blocked. Unblock them in Profile or Settings to place a call.",
      toastPlayError: "Could not play this audio clip on this browser.",
      toastNotifUnsupported: "Browser notifications not supported; in-app alerts are active.",
      toastNotifAlready: "OS notifications are already enabled.",
      toastNotifGranted: "OS alerts enabled!",
      toastNotifPerm: "Permission {perm}; in-app banner active.",
      toastDuplicatePhone: "Another contact already uses that phone number.",
      toastUpdatedLocal: "Updated locally (device contacts permission needed to sync).",
      toastUpdated: "Updated contact: {name}",
      toastContactExists: "A contact with that phone number already exists.",
      toastSavedLocal: "Saved locally (device contacts permission needed to sync).",
      toastSaved: "Saved contact: {name}",
      toastDeletedLocal: "Removed locally (could not delete from device contacts).",
      toastDeleted: "Deleted contact",
      toastDeletedName: "Deleted contact: {name}",
      toastHistoryCleared: "Call history cleared.",
      toastLogsCleared: "Cleared blocked & spam call log.",
      toastAllHeard: "All voice notes marked as heard.",
      toastAllReset: "All voice notes, logs, and contacts reset",
      toastContactsDenied: "Contacts permission denied — showing local contacts."
    },
    hi: {
      appTitle: "संपर्क",
      islandReady: "तैयार",
      ariaLangToggle: "भाषा बदलें (English या हिन्दी)",
      titleLangToggle: "भाषा बदलें (EN / हिं)",
      ariaThemeToggle: "लाइट या डार्क थीम बदलें",
      titleThemeToggle: "लाइट / डार्क थीम बदलें",
      themeLight: "लाइट",
      themeDark: "डार्क",
      notifBadgeLabel: "वॉइस नोट",
      notifNow: "अभी",
      notifDefaultTitle: "नया वॉइस नोट • 00:00",
      notifDefaultSub: "खोलने और सुनने के लिए टैप करें",
      notifDismissAria: "सूचना बंद करें",

      tabContacts: "संपर्क",
      tabRecents: "हाल की कॉल",
      tabVoicemails: "वॉइस नोट्स",
      tabFavorites: "पसंदीदा",
      tabSettings: "सेटिंग्स",
      tabbarAria: "फ़ोन ऐप टैब्स",

      contactsTitle: "संपर्क",
      contactsSubtitle: "सक्रिय नंबर, बातचीत गिनती और कॉलर वॉइस नोट्स",
      searchPlaceholder: "संपर्क खोजें...",
      searchAria: "संपर्क खोजें",
      alphaAria: "A से Z त्वरित जंप",
      jumpToAria: "{letter} पर जाएँ",
      emergencyAria: "आपातकालीन हेल्पलाइन",
      emergencyTitle: "आपातकालीन",
      builtInBadge: "अंतर्निर्मित",
      personalBadge: "निजी",
      contactsEmptyTitle: "अभी कोई संपर्क नहीं",
      contactsEmptyDesc: "कॉल करने के लिए नीचे नया संपर्क या डायलपैड का उपयोग करें।",
      addContactBtn: "नया संपर्क",

      dialpadTitle: "डायल पैड",
      openDialpadAria: "डायल पैड खोलें",
      closeDialpadAria: "डायल पैड बंद करें",
      dialPlaceholder: "नंबर दर्ज करें...",
      backspaceAria: "मिटाएं",
      callBtn: "कॉल करें",
      editBtn: "बदलें",
      editNameAria: "{name} बदलें",
      callNameAria: "{name} {phone} पर कॉल करें",

      recentsTitle: "हाल की कॉल",
      clearHistoryBtn: "इतिहास हटाएं",
      recentsSubtitle: "इनकमिंग, आउटगोइंग, वॉइस नोट्स और ब्लॉक कॉल इतिहास",
      filterHistoryAria: "कॉल इतिहास फ़िल्टर करें",
      filterAll: "सभी",
      filterMissed: "मिस्ड",
      filterVoicemails: "वॉइस नोट्स",
      recentsEmptyAllTitle: "कोई हाल की कॉल नहीं",
      recentsEmptyAllDesc: "इनकमिंग, आउटगोइंग, मिस्ड और वॉइस नोट कॉल यहाँ दिखेंगी।",
      recentsEmptyFilterTitle: "कोई मिलती कॉल नहीं",
      recentsEmptyFilterDesc: "इस फ़िल्टर में अभी कोई कॉल दर्ज नहीं है।",
      tapToSave: "सेव करने को टैप करें",
      playChip: "▶ चलाएं",
      playVmTitle: "रिकॉर्ड किया गया वॉइस नोट चलाएं",
      callOutgoing: "↗ आउटगोइंग",
      callAnswered: "↙ इनकमिंग (बात हुई)",
      callVoicemail: "🎙️ वॉइस नोट आया",
      callBlockedSpam: "🛡️ ब्लॉक (स्पैम)",
      callBlockedUnwanted: "🚫 अनचाही कॉल",
      callMissed: "↙ मिस्ड कॉल",

      voicemailsTitle: "वॉइस नोट्स",
      markAllHeard: "सभी सुना हुआ करें",
      voicemailsSubtitle: "सेव वॉइस नोट्स • प्लेबैक, पसंदीदा और एक्सपोर्ट",
      quotaPillTitle: "कुल रिकॉर्ड किए गए वॉइस नोट्स",
      quotaRecorded: "{total} / {max} रिकॉर्डेड",
      voicemailsEmptyTitle: "कोई वॉइस नोट नहीं",
      voicemailsEmptyDesc: "सुनने, पसंदीदा करने या एक्सपोर्ट के लिए वॉइस नोट्स यहाँ दिखेंगे।",
      sentShort: "भेजे",
      vmFallback: "वॉइस नोट ({dur}) • केवल कॉलर रिकॉर्डिंग",
      seekVmAria: "वॉइस नोट आगे-पीछे करें",
      playAria: "सुनें",
      pauseAria: "रोकें",
      moveSaveBtn: "मूव / सेव",
      callBackBtn: "वापस कॉल",
      deleteBtn: "हटाएं",
      unstarAria: "पसंदीदा से हटाएं",
      starAria: "पसंदीदा में जोड़ें",

      favoritesTitle: "पसंदीदा",
      favoritesSubtitle: "जल्दी सुनने के लिए स्टार किए गए वॉइस नोट्स",
      favoritesEmptyTitle: "अभी कोई पसंदीदा नहीं",
      favoritesEmptyDesc: "ज़रूरी वॉइस नोट यहाँ पिन करने के लिए स्टार आइकन पर टैप करें।",
      favouritedAria: "पसंदीदा",

      settingsTitle: "सेटिंग्स",
      settingsSubtitle: "थीम, स्पैम सुरक्षा, अलर्ट और उपयोग गाइड",
      themeSettingTitle: "थीम",
      themeSettingDesc: "लाइट और डार्क मोड के बीच बदलें",
      themeOptLight: "लाइट",
      themeOptDark: "डार्क",
      autoBlockTitle: "स्पैम कॉल स्वतः ब्लॉक करें",
      autoBlockDesc: "संदिग्ध नंबर और स्पैम कॉल अपने-आप रोकें",
      blockedTitle: "ब्लॉक किए गए",
      blockedDesc: "पूर्ण ब्लॉक (बिना घंटी रोकी गई) व स्पैम कॉल लॉग",
      blockFormTitle: "नंबर ब्लॉक करें (पूर्ण ब्लॉक)",
      optionalNamePlaceholder: "नाम / लेबल (वैकल्पिक)",
      phoneExamplePlaceholder: "फ़ोन नंबर (जैसे +91 98765 43210)",
      blockBtn: "ब्लॉक करें",
      blockedEmpty: "ब्लॉक सूची में कोई नंबर नहीं है।",
      blockedLogTitle: "ब्लॉक व स्पैम कॉल लॉग",
      clearBtn: "साफ़ करें",
      blockedLogsEmpty: "अभी कोई ब्लॉक या स्पैम कॉल दर्ज नहीं है।",
      unwantedTitle: "अनचाहे कॉलर्स",
      unwantedDesc: "व्यस्त संदेश के साथ मिस्ड कॉल के रूप में दर्ज",
      unwantedFormTitle: "अनचाहे कॉलर्स में जोड़ें",
      unwantedPhonePlaceholder: "फ़ोन नंबर (जैसे +91 800-555-0199)",
      addBtn: "जोड़ें",
      unwantedNumbersTitle: "अनचाहे नंबर",
      unwantedEmpty: "अनचाहे कॉलर्स की सूची खाली है।",
      alertsTitle: "डिवाइस / ब्राउज़र अलर्ट",
      notifUnsupportedDesc: "इस ब्राउज़र में OS नोटिफ़िकेशन उपलब्ध नहीं (इन-ऐप बैनर चालू है)",
      notifNaBtn: "उपलब्ध नहीं",
      notifGrantedDesc: "वॉइस नोट्स के लिए OS पुश अलर्ट चालू हैं",
      notifEnabledBtn: "चालू",
      notifDeniedDesc: "ब्राउज़र सेटिंग्स में ब्लॉक है (इन-ऐप बैनर चालू है)",
      notifBlockedBtn: "ब्लॉक",
      notifDefaultDesc: "वॉइस नोट्स अलर्ट के लिए चालू करें दबाएं",
      notifEnableBtn: "चालू करें",
      userGuideTitle: "उपयोग गाइड",
      userGuideDesc: "चित्रित द्विभाषी गाइड (English & हिन्दी)",
      resetAllBtn: "सभी वॉइस नोट्स, लॉग व संपर्क रीसेट करें",

      blockedCountPill: "{blocked} ब्लॉक • {logs} लॉग",
      unwantedCountPill: "{count} अनचाहे",
      numSingular: "{n} नंबर",
      numPlural: "{n} नंबर",
      eventSingular: "{n} घटना",
      eventPlural: "{n} घटनाएं",
      fullBlockSub: "{phone} • पूर्ण ब्लॉक (तुरंत रोका गया)",
      unwantedSub: "{phone} • व्यस्त संदेश → मिस्ड कॉल",
      unblockBtn: "अनब्लॉक",
      removeBtn: "हटाएं",
      spamBadge: "स्पैम पाया गया",
      blockedContactBadge: "ब्लॉक",
      unwantedListBadge: "अनचाहा",
      autoRejected: "स्वतः रोका गया",

      contactProfileAria: "संपर्क प्रोफ़ाइल",
      backToContacts: "← संपर्क",
      callChipBtn: "📞 कॉल करें",
      noVoicemails: "कोई वॉइस नोट नहीं",
      vmSingular: "{n} वॉइस नोट",
      vmPlural: "{n} वॉइस नोट्स",
      statusBlocked: "ब्लॉक किया गया",
      statusUnwanted: "अनचाहा कॉलर",
      statsLine: "{ans} बात हुई • {miss} मिस्ड • {sent}/{max} वॉइस नोट भेजे",
      profileFavAdd: "☆ पसंदीदा में जोड़ें",
      profileFavActive: "★ पसंदीदा से हटाएं",
      profileEditBtn: "✏️ बदलें",
      profileUnwantedAdd: "🔕 अनचाहे कॉलर्स",
      profileUnwantedRemove: "✓ अनचाहे से हटाएं",
      profileBlockAdd: "🚫 ब्लॉक करें",
      profileBlockRemove: "✓ अनब्लॉक करें",
      profileDeleteBtn: "🗑️ हटाएं",
      contactNoNotesTitle: "कोई वॉइस नोट नहीं",
      contactNoNotesDesc: "इस संपर्क ने अभी कोई वॉइस नोट नहीं छोड़ा है।",

      activeConvOne: "सक्रिय • {n} बातचीत",
      activeConvMany: "सक्रिय • {n} बातचीत",
      missedTimes: "{n} बार मिस्ड",
      firstTimeCaller: "पहली बार कॉलर",

      labelPersonal: "व्यक्तिगत",
      labelWork: "कार्य",
      labelOther: "अन्य",
      labelEmergency: "आपातकालीन",

      contactFormAria: "संपर्क फ़ॉर्म",
      newContactTitle: "नया संपर्क",
      editContactTitle: "संपर्क बदलें",
      contactFormMeta: "संपर्क और वॉइस नोट्स में स्थानीय रूप से सेव",
      closeFormAria: "संपर्क फ़ॉर्म बंद करें",
      fullNamePlaceholder: "पूरा नाम *",
      phoneReqPlaceholder: "फ़ोन नंबर * (जैसे +91 98765 43210)",
      emailPlaceholder: "ईमेल (वैकल्पिक)",
      labelField: "लेबल",
      notesPlaceholder: "नोट्स (वैकल्पिक)",
      emergencyBarAdd: "आपातकालीन में जोड़ें",
      emergencyBarAdded: "✓ आपातकालीन में जोड़ा गया",
      cancelBtn: "रद्द करें",
      saveContactBtn: "सेव करें",
      saveChangesBtn: "सेव करें",

      deleteModalTitle: "संपर्क हटाएं?",
      deleteConfirmMsg: "\"{name}\" ({phone}) को हटाएं? इस कॉलर के पुराने वॉइस नोट्स सुरक्षित रहेंगे।",
      deleteContactBtn: "हटाएं",

      clearHistoryModalTitle: "कॉल इतिहास हटाएं?",
      clearHistoryModalDesc: "हाल की कॉल की सभी प्रविष्टियाँ हटाएं? सेव संपर्क और वॉइस नोट्स सुरक्षित रहेंगे।",

      exportModalTitle: "मूव / सेव करें",
      closeExportAria: "एक्सपोर्ट विंडो बंद करें",
      exportFilesTitle: "फ़ाइल में सेव करें",
      exportFilesDesc: "ऑडियो फ़ाइल सीधे डिवाइस स्टोरेज में डाउनलोड करें",
      exportDriveTitle: "Google Drive में भेजें",
      exportDriveDesc: "मोबाइल पर शेयर करें या डेस्कटॉप पर डाउनलोड कर Drive खोलें",
      exportRecorderTitle: "डिफ़ॉल्ट रिकॉर्डर / ऑडियो ऐप में खोलें",
      exportRecorderDesc: "Android शेयर शीट से भेजें या डाउनलोड ऑडियो खोलें",

      justNow: "अभी",
      toastFavAdded: "पसंदीदा में जोड़ा गया",
      toastFavRemoved: "पसंदीदा से हटाया गया",
      toastHistoryEmpty: "कॉल इतिहास पहले से खाली है।",
      toastAlreadyBlocked: "यह संपर्क पहले से ब्लॉक है।",
      toastBlocked: "{name} को ब्लॉक किया गया",
      toastUnblocked: "{name} को अनब्लॉक किया गया",
      toastAlreadyUnwanted: "यह नंबर पहले से अनचाहे कॉलर्स में है।",
      toastUnwantedAdded: "{name} को अनचाहे कॉलर्स में जोड़ा गया",
      toastUnwantedRemoved: "{name} को अनचाहे कॉलर्स से हटाया गया",
      toastTapPlayAgain: "वॉइस नोट सुनने के लिए फिर से चलाएं टैप करें।",
      toastAudioUnavailable: "इस संदेश का ऑडियो उपलब्ध नहीं है।",
      toastTapAllowAudio: "ऑडियो चलाने की अनुमति के लिए फिर से टैप करें।",
      toastSavedFile: "{file} सेव किया गया",
      tipSavedFile: "\"{file}\" आपके डिवाइस के Downloads / Files फ़ोल्डर में सेव हो गया।",
      shareDriveTitle: "वॉइस नोट Google Drive में सेव करें",
      shareRecorderTitle: "वॉइस नोट रिकॉर्डर / ऑडियो ऐप में खोलें",
      shareText: "{name} का वॉइस नोट ({dur})",
      toastSharedDrive: "वॉइस नोट Google Drive में शेयर किया गया।",
      tipDriveDesktop: "\"{file}\" डाउनलोड हुआ और Google Drive नया टैब में खुला। सेव करने के लिए '+ New → File upload' दबाएं।",
      toastSharedAudioApp: "वॉइस नोट चुने गए ऑडियो ऐप में भेजा गया।",
      tipRecorderDesktop: "डेस्कटॉप ब्राउज़र सीधे ऐप हैंडऑफ़ रोकते हैं। \"{file}\" डाउनलोड हुआ — डिफ़ॉल्ट मीडिया प्लेयर में खोलने के लिए डबल-क्लिक करें।",
      toastVmDeleted: "वॉइस नोट हटाया गया ({count}/{max} सेव)",
      toastNoValidNumber: "कॉल करने के लिए वैध फ़ोन नंबर नहीं है।",
      toastBlockedCallPrevent: "यह संपर्क ब्लॉक है। कॉल करने के लिए प्रोफ़ाइल या सेटिंग्स से अनब्लॉक करें।",
      toastPlayError: "इस ब्राउज़र पर यह ऑडियो क्लिप नहीं चल सकी।",
      toastNotifUnsupported: "ब्राउज़र नोटिफ़िकेशन उपलब्ध नहीं; इन-ऐप अलर्ट चालू हैं।",
      toastNotifAlready: "OS नोटिफ़िकेशन पहले से चालू हैं।",
      toastNotifGranted: "OS अलर्ट चालू हो गए!",
      toastNotifPerm: "अनुमति स्थिति: {perm}; इन-ऐप बैनर चालू है।",
      toastDuplicatePhone: "कोई अन्य संपर्क पहले से इस फ़ोन नंबर का उपयोग करता है।",
      toastUpdatedLocal: "स्थानीय रूप से अपडेट हुआ (सिंक के लिए संपर्क अनुमति चाहिए)।",
      toastUpdated: "संपर्क अपडेट हुआ: {name}",
      toastContactExists: "इस फ़ोन नंबर का संपर्क पहले से मौजूद है।",
      toastSavedLocal: "स्थानीय रूप से सेव हुआ (सिंक के लिए संपर्क अनुमति चाहिए)।",
      toastSaved: "संपर्क सेव हुआ: {name}",
      toastDeletedLocal: "स्थानीय रूप से हटाया गया (डिवाइस संपर्कों से हटाया नहीं जा सका)।",
      toastDeleted: "संपर्क हटाया गया",
      toastDeletedName: "संपर्क हटाया गया: {name}",
      toastHistoryCleared: "कॉल इतिहास हटाया गया।",
      toastLogsCleared: "ब्लॉक व स्पैम कॉल लॉग साफ़ किया गया।",
      toastAllHeard: "सभी वॉइस नोट्स सुना हुआ चिह्नित किए गए।",
      toastAllReset: "सभी वॉइस नोट्स, लॉग और संपर्क रीसेट किए गए",
      toastContactsDenied: "संपर्क अनुमति नहीं मिली — स्थानीय संपर्क दिख रहे हैं।"
    }
  };

  function t(key, vars) {
    var dict = I18N[state.lang] || I18N.en;
    var str = dict[key];
    if (typeof str === "undefined") {
      str = I18N.en[key] || key;
    }
    if (!vars) return str;
    return String(str).replace(/\{(\w+)\}/g, function (_m, k) {
      return typeof vars[k] !== "undefined" ? String(vars[k]) : "";
    });
  }

  function getEmergencyDisplayName(ec) {
    if (!ec) return "";
    if (ec.builtIn && state.lang === "hi") {
      var idKey = String(ec.id || ec.phone || "");
      if (EMERGENCY_NAME_HI[idKey]) return EMERGENCY_NAME_HI[idKey];
    }
    return ec.name || "";
  }

  function getLabelDisplay(label) {
    if (label === "Work") return t("labelWork");
    if (label === "Other") return t("labelOther");
    if (label === "Emergency") return t("labelEmergency");
    return t("labelPersonal");
  }

  function formatActiveStatusLocalized(interaction) {
    var info = interaction || { conversations: 0, missed: 0 };
    if (info.conversations > 0) {
      return t(info.conversations === 1 ? "activeConvOne" : "activeConvMany", {
        n: info.conversations
      });
    }
    if (info.missed > 0) {
      return t("missedTimes", { n: info.missed });
    }
    return t("firstTimeCaller");
  }

  function applyLanguage(lang) {
    state.lang = Storage.saveLanguage(lang);
    document.documentElement.setAttribute("lang", state.lang);
    document.title = t("appTitle");

    if (els.langOptEn) els.langOptEn.classList.toggle("active", state.lang === "en");
    if (els.langOptHi) els.langOptHi.classList.toggle("active", state.lang === "hi");
    if (els.langToggleBtn) {
      els.langToggleBtn.setAttribute("aria-label", t("ariaLangToggle"));
      els.langToggleBtn.setAttribute("title", t("titleLangToggle"));
    }

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria-label");
      if (key) el.setAttribute("aria-label", t(key));
    });
    document.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key));
    });

    if (els.contactFormEmergencyToggle) {
      syncEmergencyBarUI(Boolean(els.contactFormEmergencyToggle.checked));
    }
    if (els.contactFormTitle && els.contactFormSubmitBtn) {
      var editing = Boolean(state.editingContactId);
      els.contactFormTitle.textContent = editing ? t("editContactTitle") : t("newContactTitle");
      els.contactFormSubmitBtn.textContent = editing ? t("saveChangesBtn") : t("saveContactBtn");
    }

    applyTheme(Storage.getSavedTheme());
    updateNotificationStatusUi();
    updateGlobalHeaderTitle();
    if (state.meta) {
      renderAll();
    }
  }

  function updateGlobalHeaderTitle() {
    if (!els.globalHeaderTitle) return;
    var keyMap = {
      contacts: "contactsTitle",
      recents: "recentsTitle",
      voicemail: "voicemailsTitle",
      favorites: "favoritesTitle",
      settings: "settingsTitle"
    };
    var key = keyMap[state.activeTab] || "contactsTitle";
    els.globalHeaderTitle.setAttribute("data-i18n", key);
    els.globalHeaderTitle.textContent = t(key);
  }

  function formatTimestamp(ts) {
    var d = new Date(ts);
    var now = new Date();
    var diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (diffSec < 45) return t("justNow");
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  }

  function formatCallHistoryTime(ts) {
    var d = new Date(ts);
    var now = new Date();
    var timeStr = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (d.toDateString() === now.toDateString()) {
      return timeStr;
    }
    return d.toLocaleDateString([], { month: "short", day: "numeric" }) + ", " + timeStr;
  }

  function updateStatusClock() {
    if (!els.statusTime) return;
    var now = new Date();
    els.statusTime.textContent = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  }

  var toastTimer = null;
  function showToast(msg) {
    if (!els.iosToast) return;
    els.iosToast.textContent = msg;
    els.iosToast.classList.remove("hidden");
    if (toastTimer) global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () {
      els.iosToast.classList.add("hidden");
    }, 3400);
  }

  function findContactByNumber(phoneOrId) {
    var norm = Storage.normalizeCallerId(phoneOrId);
    return (state.meta.contacts || []).find(function (c) {
      return Storage.normalizeCallerId(c.id || c.phone) === norm;
    }) || null;
  }

  function getCallerSentCount(callerId) {
    var norm = Storage.normalizeCallerId(callerId);
    return Number((state.meta.senderCounts && state.meta.senderCounts[norm]) || 0);
  }

  function getContactVoicemails(contactId) {
    var norm = Storage.normalizeCallerId(contactId);
    return state.messages.filter(function (m) {
      return Storage.normalizeCallerId(m.callerId) === norm;
    });
  }

  function getMessageAudioUrl(msg) {
    if (!msg || !msg.blob) return "";
    if (!state.objectUrls[msg.id]) {
      state.objectUrls[msg.id] = URL.createObjectURL(msg.blob);
    }
    return state.objectUrls[msg.id];
  }

  function revokeMessageUrl(id) {
    if (state.objectUrls[id]) {
      URL.revokeObjectURL(state.objectUrls[id]);
      delete state.objectUrls[id];
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    closeContactDetail();
    closeExportModal();
    closeContactFormModal();
    closeConfirmDeleteModal();
    closeConfirmClearHistoryModal();
    document.querySelectorAll(".tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
    });
    document.querySelectorAll(".tab-view").forEach(function (view) {
      view.classList.toggle("active", view.id === "view-" + tabName);
    });
    updateGlobalHeaderTitle();
  }

  function applyTheme(theme) {
    var val = Storage.saveTheme(theme);
    document.documentElement.setAttribute("data-theme", val);
    if (els.metaThemeColor) {
      els.metaThemeColor.setAttribute("content", val === "dark" ? "#0f0a1a" : "#ffffff");
    }
    if (els.themeToggleIcon) {
      els.themeToggleIcon.textContent = val === "dark" ? "🌙" : "☀️";
    }
    if (els.themeToggleLabel) {
      els.themeToggleLabel.textContent = val === "dark" ? t("themeDark") : t("themeLight");
    }
    if (els.themeSelect) {
      els.themeSelect.value = val;
    }
    if (state.meta && state.meta.settings) {
      state.meta.settings.theme = val;
    }
  }

  function updateNotificationStatusUi() {
    if (!els.notifStatusDesc || !els.enableNotifBtn) return;
    if (!("Notification" in global)) {
      els.notifStatusDesc.textContent = t("notifUnsupportedDesc");
      els.enableNotifBtn.disabled = true;
      els.enableNotifBtn.textContent = t("notifNaBtn");
      return;
    }
    var perm = global.Notification.permission;
    if (perm === "granted") {
      els.notifStatusDesc.textContent = t("notifGrantedDesc");
      els.enableNotifBtn.textContent = t("notifEnabledBtn");
    } else if (perm === "denied") {
      els.notifStatusDesc.textContent = t("notifDeniedDesc");
      els.enableNotifBtn.textContent = t("notifBlockedBtn");
    } else {
      els.notifStatusDesc.textContent = t("notifDefaultDesc");
      els.enableNotifBtn.textContent = t("notifEnableBtn");
    }
  }

  function requestNotificationPermissionOnGesture() {
    if (!("Notification" in global)) return;
    if (global.Notification.permission === "default") {
      try {
        var res = global.Notification.requestPermission();
        if (res && typeof res.then === "function") {
          res.then(updateNotificationStatusUi).catch(function () {});
        }
      } catch (_e) {}
    }
  }

  function hidePushBanner() {
    if (state.notifBannerTimerId !== null) {
      global.clearTimeout(state.notifBannerTimerId);
      state.notifBannerTimerId = null;
    }
    if (els.pushNotificationBanner) {
      els.pushNotificationBanner.classList.add("hidden");
    }
  }

  function dispatchOsNotification(title, body, tag, onClickTargetTab, messageId) {
    if (!("Notification" in global) || global.Notification.permission !== "granted") return;
    var notifOpts = {
      body: body,
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: tag
    };
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready
        .then(function (reg) {
          return reg.showNotification(title, notifOpts);
        })
        .catch(function () {});
    } else {
      try {
        var osNotif = new global.Notification(title, notifOpts);
        osNotif.onclick = function () {
          global.focus();
          if (messageId) {
            openVoicemailFromNotification(messageId);
          } else {
            hidePushBanner();
            switchTab(onClickTargetTab || "blocked");
          }
        };
      } catch (_e) {}
    }
  }

  function openVoicemailFromNotification(id) {
    hidePushBanner();
    closeContactDetail();
    closeExportModal();
    state.expandedMessageId = id;
    switchTab("voicemail");
    playVoicemail(id, true);
  }

  async function recordInteraction(callerId, outcome) {
    var norm = Storage.normalizeCallerId(callerId);
    if (!state.meta.interactions) state.meta.interactions = {};
    var cur = Storage.getInteraction(state.meta.interactions, norm);

    if (outcome === "answered") {
      cur.answered += 1;
      cur.conversations += 1;
    } else if (outcome === "voicemail") {
      cur.missed += 1;
      cur.conversations += 1;
    } else if (outcome === "missed") {
      cur.missed += 1;
    } else if (outcome === "blocked") {
      cur.blocked += 1;
    }

    cur.lastSeenAt = Date.now();
    state.meta.interactions[norm] = cur;
    await Storage.saveMeta(state.meta);
    return cur;
  }

  function getActiveBadgeClass(interaction) {
    if (interaction.conversations > 0) return "active-badge";
    if (interaction.missed > 0) return "active-badge missed-warn";
    return "active-badge first-time";
  }

  function sortContactsList(contacts) {
    return Storage.sortContactsAlphabetically(contacts);
  }

  function renderQuotas() {
    var total = state.messages.length;
    var maxTotal = Storage.MAX_TOTAL_MESSAGES;
    var totalText = t("quotaRecorded", { total: total, max: maxTotal });

    if (els.mailboxQuotaText) {
      els.mailboxQuotaText.textContent = totalText;
    }
    if (els.mailboxQuotaPill) {
      els.mailboxQuotaPill.classList.toggle("full", total >= maxTotal);
    }

    if (total > 0) {
      els.unreadBadge.textContent = String(total);
      els.unreadBadge.classList.remove("hidden");
    } else {
      els.unreadBadge.classList.add("hidden");
    }

    var favCount = state.messages.filter(function (m) {
      return Boolean(m.starred);
    }).length;
    if (favCount > 0) {
      els.favoritesBadge.textContent = String(favCount);
      els.favoritesBadge.classList.remove("hidden");
    } else {
      els.favoritesBadge.classList.add("hidden");
    }
  }

  function createStarSvg(filled) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", filled ? "currentColor" : "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    var poly = document.createElementNS(ns, "polygon");
    poly.setAttribute("points", "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2");
    svg.appendChild(poly);
    return svg;
  }

  async function toggleStarVoicemail(id) {
    var target = state.messages.find(function (m) {
      return m.id === id;
    });
    if (!target) return;
    target.starred = !target.starred;
    await Storage.saveMessage(target);
    Storage.syncStarredIds(state.messages);
    renderAll();
    showToast(target.starred ? t("toastFavAdded") : t("toastFavRemoved"));
  }

  function createVoicemailCard(msg, scope) {
    var isExpanded = state.expandedMessageId === msg.id;
    var isPlaying = state.playingMessageId === msg.id && !audioPlayer.paused;
    var sentCount = getCallerSentCount(msg.callerId);

    var card = document.createElement("article");
    card.className = "vm-card" + (isExpanded ? " expanded" : "");
    card.setAttribute("role", "listitem");
    card.setAttribute("data-vm-card-id", msg.id);

    var top = document.createElement("div");
    top.className = "vm-card-top";
    top.addEventListener("click", function () {
      toggleExpandVoicemail(msg.id);
    });

    var dot = document.createElement("span");
    dot.className = "unread-dot" + (msg.read ? " read" : "");

    var starBtn = document.createElement("button");
    starBtn.type = "button";
    starBtn.className = "star-btn" + (msg.starred ? " starred" : "");
    starBtn.setAttribute("aria-label", msg.starred ? t("unstarAria") : t("starAria"));
    starBtn.title = msg.starred ? t("unstarAria") : t("starAria");
    starBtn.appendChild(createStarSvg(Boolean(msg.starred)));
    starBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleStarVoicemail(msg.id);
    });

    var mainInfo = document.createElement("div");
    mainInfo.className = "vm-main-info";

    var nameRow = document.createElement("div");
    nameRow.className = "vm-name-row";

    var nameEl = document.createElement("span");
    nameEl.className = "vm-caller";
    nameEl.textContent = msg.callerName;

    var badgeMini = document.createElement("span");
    badgeMini.className = "vm-badge-mini";
    badgeMini.textContent = sentCount + "/" + Storage.MAX_MESSAGES_PER_USER + " " + t("sentShort");

    nameRow.appendChild(nameEl);
    nameRow.appendChild(badgeMini);

    var subEl = document.createElement("div");
    subEl.className = "vm-sub";
    subEl.textContent = msg.callerPhone;

    mainInfo.appendChild(nameRow);
    mainInfo.appendChild(subEl);

    var metaRight = document.createElement("div");
    metaRight.className = "vm-meta-right";

    var timeEl = document.createElement("div");
    timeEl.className = "vm-time";
    timeEl.textContent = formatTimestamp(msg.createdAt);

    var durEl = document.createElement("div");
    durEl.className = "vm-dur";
    durEl.textContent = formatDuration(msg.durationSec);

    metaRight.appendChild(timeEl);
    metaRight.appendChild(durEl);

    top.appendChild(dot);
    top.appendChild(starBtn);
    top.appendChild(mainInfo);
    top.appendChild(metaRight);
    card.appendChild(top);

    if (isExpanded) {
      var player = document.createElement("div");
      player.className = "vm-player";

      var transcript = document.createElement("div");
      transcript.className = "vm-transcript";
      transcript.textContent =
        msg.transcript && msg.transcript.trim()
          ? '“' + msg.transcript.trim() + '”'
          : t("vmFallback", { dur: formatDuration(msg.durationSec) });
      player.appendChild(transcript);

      var wave = document.createElement("div");
      wave.className = "vm-wave-bars";
      var peaks = Array.isArray(msg.peaks) && msg.peaks.length ? msg.peaks : new Array(32).fill(0.35);
      var effectiveDur = (audioPlayer.duration && isFinite(audioPlayer.duration))
        ? audioPlayer.duration
        : Math.max(1, msg.durationSec || 1);
      var progressRatio = 0;
      if (state.playingMessageId === msg.id) {
        progressRatio = Math.min(1, audioPlayer.currentTime / effectiveDur);
      }
      peaks.forEach(function (pk, idx) {
        var bar = document.createElement("span");
        bar.className = "vm-wave-bar" + (idx / peaks.length < progressRatio ? " played" : "");
        bar.style.height = Math.round(Math.max(4, pk * 26)) + "px";
        wave.appendChild(bar);
      });
      player.appendChild(wave);

      var scrubberRow = document.createElement("div");
      scrubberRow.className = "vm-scrubber-row";

      var curLabel = document.createElement("span");
      curLabel.className = "vm-time-label";
      curLabel.setAttribute("data-vm-cur-time", msg.id);
      curLabel.id = "curTime-" + scope + "-" + msg.id;
      curLabel.textContent =
        state.playingMessageId === msg.id ? formatDuration(audioPlayer.currentTime) : "00:00";

      var scrubber = document.createElement("input");
      scrubber.type = "range";
      scrubber.min = "0";
      scrubber.max = "100";
      scrubber.value = String(Math.round(progressRatio * 100));
      scrubber.className = "vm-scrubber";
      scrubber.setAttribute("aria-label", t("seekVmAria"));
      scrubber.addEventListener("input", function () {
        if (state.playingMessageId !== msg.id) {
          playVoicemail(msg.id, true);
        }
        var dur = (audioPlayer.duration && isFinite(audioPlayer.duration))
          ? audioPlayer.duration
          : Math.max(1, msg.durationSec || 1);
        audioPlayer.currentTime = (Number(scrubber.value) / 100) * dur;
      });

      var totLabel = document.createElement("span");
      totLabel.className = "vm-time-label";
      totLabel.textContent = formatDuration(msg.durationSec);

      scrubberRow.appendChild(curLabel);
      scrubberRow.appendChild(scrubber);
      scrubberRow.appendChild(totLabel);
      player.appendChild(scrubberRow);

      var ctrls = document.createElement("div");
      ctrls.className = "vm-player-controls";

      var leftCtrls = document.createElement("div");
      leftCtrls.className = "vm-ctrl-left";

      var playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "play-pill-btn";
      playBtn.textContent = isPlaying ? "❚❚" : "▶";
      playBtn.setAttribute("aria-label", isPlaying ? t("pauseAria") : t("playAria"));
      playBtn.addEventListener("click", function () {
        playVoicemail(msg.id);
      });

      var speedBtn = document.createElement("button");
      speedBtn.type = "button";
      speedBtn.className = "speed-btn";
      speedBtn.textContent = state.playbackRate + "x";
      speedBtn.addEventListener("click", function () {
        var next = state.playbackRate === 1 ? 1.5 : state.playbackRate === 1.5 ? 2 : 1;
        state.playbackRate = next;
        audioPlayer.playbackRate = next;
        renderAll();
      });

      leftCtrls.appendChild(playBtn);
      leftCtrls.appendChild(speedBtn);

      var rightCtrls = document.createElement("div");
      rightCtrls.className = "vm-ctrl-left";

      var exportBtn = document.createElement("button");
      exportBtn.type = "button";
      exportBtn.className = "icon-action-btn export-btn";
      exportBtn.textContent = t("moveSaveBtn");
      exportBtn.addEventListener("click", function () {
        openExportModal(msg.id);
      });

      var callBackBtn = document.createElement("button");
      callBackBtn.type = "button";
      callBackBtn.className = "icon-action-btn callback";
      callBackBtn.textContent = t("callBackBtn");
      callBackBtn.addEventListener("click", function () {
        closeContactDetail();
        placeRealCall({ id: msg.callerId, name: msg.callerName, phone: msg.callerPhone });
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-action-btn delete";
      delBtn.textContent = t("deleteBtn");
      delBtn.addEventListener("click", function () {
        deleteVoicemail(msg.id);
      });

      rightCtrls.appendChild(exportBtn);
      rightCtrls.appendChild(callBackBtn);
      rightCtrls.appendChild(delBtn);

      ctrls.appendChild(leftCtrls);
      ctrls.appendChild(rightCtrls);
      player.appendChild(ctrls);
      card.appendChild(player);
    }

    return card;
  }

  function dialPhoneNumber(phone) {
    var telNum = String(phone || "").replace(/[^\d+*#]/g, "");
    if (telNum) {
      global.location.href = "tel:" + telNum;
    }
  }

  function renderEmergencySection(query) {
    if (!els.emergencySection || !els.emergencyList || !els.emergencyToggleBtn || !els.emergencyCountBadge) {
      return;
    }
    var customEmergency = sortContactsList(
      (state.meta.contacts || []).filter(function (c) {
        return Boolean(c && c.isEmergency && !c.builtIn);
      })
    );
    var builtInEmergency = Storage.EMERGENCY_CONTACTS || [];
    var combined = customEmergency.concat(builtInEmergency);

    var matched = combined.filter(function (ec) {
      if (!query) return true;
      var sourceLabel = ec.builtIn ? "built-in" : "personal";
      var sourceLabelHi = ec.builtIn ? "अंतर्निर्मित" : "निजी";
      var hiName = ec.builtIn ? (EMERGENCY_NAME_HI[String(ec.id || ec.phone || "")] || "") : "";
      return (
        ec.name.toLowerCase().indexOf(query) !== -1 ||
        hiName.toLowerCase().indexOf(query) !== -1 ||
        String(ec.phone).toLowerCase().indexOf(query) !== -1 ||
        sourceLabel.indexOf(query) !== -1 ||
        sourceLabelHi.indexOf(query) !== -1 ||
        "emergency".indexOf(query) !== -1 ||
        "आपातकालीन".indexOf(query) !== -1
      );
    });

    els.emergencyCountBadge.textContent = String(matched.length);
    els.emergencySection.classList.toggle("hidden", Boolean(query) && matched.length === 0);

    var shouldExpand = query ? matched.length > 0 : state.emergencyExpanded;
    els.emergencyList.classList.toggle("hidden", !shouldExpand);
    els.emergencyToggleBtn.setAttribute("aria-expanded", shouldExpand ? "true" : "false");

    var list = els.emergencyList;
    list.innerHTML = "";
    matched.forEach(function (ec) {
      var isBuiltIn = Boolean(ec.builtIn);
      var row = document.createElement("div");
      row.className = "emergency-row";
      row.setAttribute("role", "listitem");
      row.addEventListener("click", function () {
        if (isBuiltIn) {
          dialPhoneNumber(ec.phone);
        } else {
          openContactDetail(ec.id);
        }
      });

      var info = document.createElement("div");
      info.className = "emergency-row-info";

      var titleLine = document.createElement("div");
      titleLine.className = "emergency-row-title-line";

      var displayName = getEmergencyDisplayName(ec);
      var nameEl = document.createElement("span");
      nameEl.className = "emergency-row-name";
      nameEl.textContent = displayName;

      var sourcePill = document.createElement("span");
      sourcePill.className = "emergency-source-pill " + (isBuiltIn ? "built-in" : "personal");
      sourcePill.textContent = isBuiltIn ? t("builtInBadge") : t("personalBadge");

      titleLine.appendChild(nameEl);
      titleLine.appendChild(sourcePill);

      var numEl = document.createElement("span");
      numEl.className = "emergency-row-number";
      numEl.textContent = ec.phone;

      info.appendChild(titleLine);
      info.appendChild(numEl);

      var actions = document.createElement("div");
      actions.className = "emergency-row-actions";

      if (!isBuiltIn) {
        var editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "call-chip-btn emergency-edit-btn";
        editBtn.textContent = t("editBtn");
        editBtn.setAttribute("aria-label", t("editNameAria", { name: displayName }));
        editBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          openContactFormModal(ec);
        });
        actions.appendChild(editBtn);
      }

      var callBtn = document.createElement("button");
      callBtn.type = "button";
      callBtn.className = "call-chip-btn emergency-call-btn";
      callBtn.textContent = t("callBtn");
      callBtn.setAttribute("aria-label", t("callNameAria", { name: displayName, phone: ec.phone }));
      callBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        dialPhoneNumber(ec.phone);
      });
      actions.appendChild(callBtn);

      row.appendChild(info);
      row.appendChild(actions);
      list.appendChild(row);
    });
  }

  var alphaClearTimerId = null;

  function highlightAlphaLetter(letter, autoClear) {
    if (!els.alphaIndexBar) return;
    els.alphaIndexBar.querySelectorAll(".alpha-index-item").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-index-letter") === letter);
    });
    if (alphaClearTimerId) {
      global.clearTimeout(alphaClearTimerId);
      alphaClearTimerId = null;
    }
    if (autoClear && letter) {
      alphaClearTimerId = global.setTimeout(function () {
        if (!els.alphaIndexBar) return;
        els.alphaIndexBar.querySelectorAll(".alpha-index-item.active").forEach(function (btn) {
          btn.classList.remove("active");
        });
        alphaClearTimerId = null;
      }, 450);
    }
  }

  function jumpToContactLetter(letter, smooth) {
    if (!letter || !els.contactsList || !els.contactsScrollBody) return;
    var safeSelector = letter === "#"
      ? '[data-letter-header="#"], [data-letter="#"]'
      : '[data-letter-header="' + letter + '"], [data-letter="' + letter + '"]';
    var header = els.contactsList.querySelector(safeSelector);
    if (!header) return;
    var scrollRect = els.contactsScrollBody.getBoundingClientRect();
    var headerRect = header.getBoundingClientRect();
    var targetTop = Math.max(0, els.contactsScrollBody.scrollTop + (headerRect.top - scrollRect.top) - 4);
    els.contactsScrollBody.scrollTo({
      top: targetTop,
      behavior: smooth ? "smooth" : "auto"
    });
  }

  function renderAlphaIndexBar(availableLetters, hasHash) {
    if (!els.alphaIndexBar) return;
    var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    if (hasHash) letters.push("#");
    els.alphaIndexBar.innerHTML = "";
    letters.forEach(function (letter) {
      var btn = document.createElement("button");
      btn.type = "button";
      var hasEntries = Boolean(availableLetters[letter]);
      btn.className = "alpha-index-item" + (hasEntries ? "" : " empty");
      btn.setAttribute("data-index-letter", letter);
      btn.setAttribute("aria-label", t("jumpToAria", { letter: letter }));
      btn.textContent = letter;
      els.alphaIndexBar.appendChild(btn);
    });
  }

  function renderContacts() {
    var list = els.contactsList;
    list.innerHTML = "";

    var query = (state.contactSearchQuery || "").trim().toLowerCase();
    renderEmergencySection(query);

    var filtered = sortContactsList(state.meta.contacts).filter(function (c) {
      if (!query) return true;
      return (
        c.name.toLowerCase().indexOf(query) !== -1 ||
        c.phone.toLowerCase().indexOf(query) !== -1 ||
        (c.label && c.label.toLowerCase().indexOf(query) !== -1)
      );
    });

    els.contactsEmpty.classList.toggle("hidden", filtered.length > 0);

    var availableLetters = {};
    var hasHash = false;
    var currentLetter = "";

    filtered.forEach(function (c) {
      var groupLetter = Storage.getContactLetterGroup(c.name);
      availableLetters[groupLetter] = true;
      if (groupLetter === "#") hasHash = true;

      if (groupLetter !== currentLetter) {
        currentLetter = groupLetter;
        var header = document.createElement("div");
        header.className = "contact-group-header";
        header.setAttribute("data-letter", groupLetter);
        header.setAttribute("data-letter-header", groupLetter);
        header.setAttribute("role", "heading");
        header.setAttribute("aria-level", "3");
        header.textContent = groupLetter;
        list.appendChild(header);
      }

      var contactMsgs = getContactVoicemails(c.id);
      var vmCount = contactMsgs.length;
      var interaction = Storage.getInteraction(state.meta.interactions, c.id);

      var row = document.createElement("div");
      row.className = "list-row clickable";
      row.setAttribute("role", "listitem");
      row.addEventListener("click", function () {
        openContactDetail(c.id);
      });

      var left = document.createElement("div");
      left.className = "row-left";

      var avatar = document.createElement("div");
      avatar.className = "avatar-sm";
      avatar.textContent = Storage.getInitials(c.name);

      var info = document.createElement("div");
      info.style.minWidth = "0";

      var titleWrap = document.createElement("div");
      titleWrap.className = "contact-title-wrap";

      var title = document.createElement("div");
      title.className = "row-title";
      title.textContent = c.name;
      titleWrap.appendChild(title);

      if (c.isFavorite) {
        var favStar = document.createElement("span");
        favStar.className = "contact-fav-star";
        favStar.setAttribute("aria-label", t("favouritedAria"));
        favStar.textContent = "★";
        titleWrap.appendChild(favStar);
      }

      var sub = document.createElement("div");
      sub.className = "row-sub";
      sub.textContent = c.phone + " • " + getLabelDisplay(c.label || "Personal");

      var badgesRow = document.createElement("div");
      badgesRow.className = "contact-meta-badges";

      if (c.isEmergency) {
        var emergencyTag = document.createElement("span");
        emergencyTag.className = "label-pill emergency-pill";
        emergencyTag.textContent = t("labelEmergency");
        badgesRow.appendChild(emergencyTag);
      }

      if (!c.isEmergency || interaction.conversations > 0 || interaction.missed > 0) {
        var activeBadge = document.createElement("span");
        activeBadge.className = getActiveBadgeClass(interaction);
        activeBadge.textContent = formatActiveStatusLocalized(interaction);
        badgesRow.appendChild(activeBadge);
      }

      if (vmCount > 0) {
        var vmTag = document.createElement("span");
        vmTag.className = "quota-tag";
        vmTag.textContent = t(vmCount === 1 ? "vmSingular" : "vmPlural", { n: vmCount });
        badgesRow.appendChild(vmTag);
      }

      info.appendChild(titleWrap);
      info.appendChild(sub);
      info.appendChild(badgesRow);
      left.appendChild(avatar);
      left.appendChild(info);

      var right = document.createElement("div");
      right.className = "row-right";

      var callBtn = document.createElement("button");
      callBtn.type = "button";
      callBtn.className = "call-chip-btn";
      callBtn.textContent = t("callBtn");
      callBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        placeRealCall(c);
      });

      right.appendChild(callBtn);

      row.appendChild(left);
      row.appendChild(right);
      list.appendChild(row);
    });

    renderAlphaIndexBar(availableLetters, hasHash);
  }

  function getCallTypeMeta(callType) {
    switch (callType) {
      case "outgoing":
        return { cls: "outgoing", label: t("callOutgoing") };
      case "answered":
        return { cls: "answered", label: t("callAnswered") };
      case "voicemail":
        return { cls: "voicemail", label: t("callVoicemail") };
      case "blocked_spam":
        return { cls: "blocked", label: t("callBlockedSpam") };
      case "blocked_unwanted":
        return { cls: "blocked", label: t("callBlockedUnwanted") };
      default:
        return { cls: "missed", label: t("callMissed") };
    }
  }

  function renderRecents() {
    var list = els.recentsList;
    if (!list) return;
    list.innerHTML = "";

    var allHistory = state.meta.callHistory || [];
    var filter = state.recentsFilter || "all";
    var filtered = allHistory.filter(function (entry) {
      if (filter === "all") return true;
      if (filter === "missed") return entry.callType === "missed";
      if (filter === "voicemail") return entry.callType === "voicemail";
      return true;
    });

    if (els.recentsFilterBar) {
      els.recentsFilterBar.querySelectorAll(".filter-pill").forEach(function (pill) {
        var isActive = pill.getAttribute("data-filter") === filter;
        pill.classList.toggle("active", isActive);
        pill.setAttribute("aria-selected", isActive ? "true" : "false");
      });
    }

    var isEmpty = filtered.length === 0;
    els.recentsEmpty.classList.toggle("hidden", !isEmpty);
    if (isEmpty) {
      els.recentsEmptyTitle.textContent =
        filter === "all" ? t("recentsEmptyAllTitle") : t("recentsEmptyFilterTitle");
      els.recentsEmptyDesc.textContent =
        filter === "all" ? t("recentsEmptyAllDesc") : t("recentsEmptyFilterDesc");
    }

    filtered.forEach(function (entry) {
      var savedContact = findContactByNumber(entry.callerId || entry.callerPhone);
      var displayName = savedContact ? savedContact.name : (entry.callerName || entry.callerPhone);
      var displayPhone = savedContact ? savedContact.phone : entry.callerPhone;
      var meta = getCallTypeMeta(entry.callType);

      var hasVoicemail = Boolean(
        entry.voicemailId &&
          state.messages.some(function (m) {
            return m.id === entry.voicemailId;
          })
      );

      var row = document.createElement("div");
      row.className = "list-row clickable";
      row.setAttribute("role", "listitem");
      row.addEventListener("click", function () {
        if (savedContact) {
          openContactDetail(savedContact.id);
        } else {
          openContactFormModal({
            id: "",
            name: entry.callerName && entry.callerName !== entry.callerPhone ? entry.callerName : "",
            phone: displayPhone,
            email: "",
            label: "Personal",
            notes: ""
          });
        }
      });

      var left = document.createElement("div");
      left.className = "row-left";

      var avatar = document.createElement("div");
      avatar.className = "avatar-sm";
      avatar.textContent = Storage.getInitials(displayName);

      var info = document.createElement("div");
      info.style.minWidth = "0";

      var title = document.createElement("div");
      title.className = "row-title" + (entry.callType === "missed" || entry.callType === "blocked_spam" || entry.callType === "blocked_unwanted" ? " missed" : "");
      title.textContent = displayName;

      var sub = document.createElement("div");
      sub.className = "row-sub";
      var durPart = typeof entry.durationSec === "number" && entry.durationSec > 0
        ? " • " + formatDuration(entry.durationSec)
        : "";
      sub.textContent = formatCallHistoryTime(entry.timestamp) + durPart;

      var badgeWrap = document.createElement("div");
      badgeWrap.className = "contact-meta-badges";
      var badgeEl = document.createElement("span");
      badgeEl.className = "call-type-badge " + meta.cls;
      badgeEl.textContent = meta.label;
      badgeWrap.appendChild(badgeEl);

      if (!savedContact) {
        var unsavedTag = document.createElement("span");
        unsavedTag.className = "vm-badge-mini";
        unsavedTag.textContent = t("tapToSave");
        badgeWrap.appendChild(unsavedTag);
      }

      info.appendChild(title);
      info.appendChild(sub);
      info.appendChild(badgeWrap);
      left.appendChild(avatar);
      left.appendChild(info);

      var right = document.createElement("div");
      right.className = "recents-row-actions";

      if (hasVoicemail) {
        var playVmBtn = document.createElement("button");
        playVmBtn.type = "button";
        playVmBtn.className = "play-vm-chip";
        playVmBtn.textContent = t("playChip");
        playVmBtn.title = t("playVmTitle");
        playVmBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          openVoicemailFromNotification(entry.voicemailId);
        });
        right.appendChild(playVmBtn);
      }

      var callBtn = document.createElement("button");
      callBtn.type = "button";
      callBtn.className = "call-chip-btn";
      callBtn.textContent = t("callBtn");
      callBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        placeRealCall(
          savedContact || { id: entry.callerId, name: displayName, phone: displayPhone }
        );
      });
      right.appendChild(callBtn);

      row.appendChild(left);
      row.appendChild(right);
      list.appendChild(row);
    });
  }

  function renderVoicemails() {
    var list = els.voicemailList;
    list.innerHTML = "";
    var hasMessages = state.messages.length > 0;
    els.voicemailEmpty.classList.toggle("hidden", hasMessages);

    state.messages.forEach(function (msg) {
      list.appendChild(createVoicemailCard(msg, "inbox"));
    });
  }

  function renderFavorites() {
    var list = els.favoritesList;
    list.innerHTML = "";
    var starred = state.messages.filter(function (m) {
      return Boolean(m.starred);
    });
    els.favoritesEmpty.classList.toggle("hidden", starred.length > 0);
    starred.forEach(function (msg) {
      list.appendChild(createVoicemailCard(msg, "fav"));
    });
  }

  function renderBlockedTab() {
    var blockedList = state.meta.blockedList || [];
    var unwanted = state.meta.unwantedList || [];
    var logs = state.meta.blockedLogs || [];

    if (els.blockedSectionCountPill) {
      els.blockedSectionCountPill.textContent = t("blockedCountPill", {
        blocked: blockedList.length,
        logs: logs.length
      });
    }
    if (els.unwantedSectionCountPill) {
      els.unwantedSectionCountPill.textContent = t("unwantedCountPill", {
        count: unwanted.length
      });
    }

    // 1. Blocked Contacts List
    els.blockedContactsCountLabel.textContent = t(
      blockedList.length === 1 ? "numSingular" : "numPlural",
      { n: blockedList.length }
    );
    els.blockedContactsList.innerHTML = "";
    els.blockedContactsEmpty.classList.toggle("hidden", blockedList.length > 0);

    blockedList.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.setAttribute("role", "listitem");

      var left = document.createElement("div");
      left.className = "row-left";

      var avatar = document.createElement("div");
      avatar.className = "avatar-sm";
      avatar.textContent = Storage.getInitials(item.name || item.phone);

      var info = document.createElement("div");
      var title = document.createElement("div");
      title.className = "row-title";
      title.textContent = item.name || item.phone;

      var sub = document.createElement("div");
      sub.className = "row-sub";
      sub.textContent = t("fullBlockSub", { phone: item.phone });

      info.appendChild(title);
      info.appendChild(sub);
      left.appendChild(avatar);
      left.appendChild(info);

      var right = document.createElement("div");
      right.className = "row-right";
      var unblockBtn = document.createElement("button");
      unblockBtn.type = "button";
      unblockBtn.className = "call-chip-btn";
      unblockBtn.textContent = t("unblockBtn");
      unblockBtn.addEventListener("click", function () {
        unblockBlockedNumber(item.id, item);
      });
      right.appendChild(unblockBtn);

      row.appendChild(left);
      row.appendChild(right);
      els.blockedContactsList.appendChild(row);
    });

    // 2. Unwanted List
    els.unwantedCountLabel.textContent = t(
      unwanted.length === 1 ? "numSingular" : "numPlural",
      { n: unwanted.length }
    );
    els.unwantedList.innerHTML = "";
    els.unwantedEmpty.classList.toggle("hidden", unwanted.length > 0);

    unwanted.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.setAttribute("role", "listitem");

      var left = document.createElement("div");
      left.className = "row-left";

      var avatar = document.createElement("div");
      avatar.className = "avatar-sm";
      avatar.textContent = Storage.getInitials(item.name || item.phone);

      var info = document.createElement("div");
      var title = document.createElement("div");
      title.className = "row-title";
      title.textContent = item.name || item.phone;

      var sub = document.createElement("div");
      sub.className = "row-sub";
      sub.textContent = t("unwantedSub", { phone: item.phone });

      info.appendChild(title);
      info.appendChild(sub);
      left.appendChild(avatar);
      left.appendChild(info);

      var right = document.createElement("div");
      right.className = "row-right";
      var restoreBtn = document.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "call-chip-btn";
      restoreBtn.textContent = t("removeBtn");
      restoreBtn.addEventListener("click", function () {
        removeUnwantedNumber(item.id, item);
      });
      right.appendChild(restoreBtn);

      row.appendChild(left);
      row.appendChild(right);
      els.unwantedList.appendChild(row);
    });

    var logs = state.meta.blockedLogs || [];
    els.blockedLogsCountLabel.textContent = t(
      logs.length === 1 ? "eventSingular" : "eventPlural",
      { n: logs.length }
    );
    els.blockedLogsList.innerHTML = "";
    els.blockedLogsEmpty.classList.toggle("hidden", logs.length > 0);

    logs.forEach(function (log) {
      var row = document.createElement("div");
      row.className = "list-row";
      row.setAttribute("role", "listitem");

      var left = document.createElement("div");
      left.className = "row-left";

      var avatar = document.createElement("div");
      avatar.className = "avatar-sm";
      avatar.textContent = log.type === "spam" ? "!" : "✕";

      var info = document.createElement("div");
      var titleRow = document.createElement("div");
      titleRow.className = "vm-name-row";

      var title = document.createElement("span");
      title.className = "row-title missed";
      title.textContent = log.callerName || log.callerPhone;

      var badge = document.createElement("span");
      badge.className = log.type === "unwanted" ? "unwanted-badge" : "spam-badge";
      badge.textContent = log.badge || (log.type === "spam" ? t("spamBadge") : log.type === "blocked" ? t("blockedContactBadge") : t("unwantedListBadge"));

      titleRow.appendChild(title);
      titleRow.appendChild(badge);

      var sub = document.createElement("div");
      sub.className = "row-sub";
      sub.textContent = log.callerPhone + " • " + (log.reason || t("autoRejected"));

      info.appendChild(titleRow);
      info.appendChild(sub);
      left.appendChild(avatar);
      left.appendChild(info);

      var right = document.createElement("div");
      right.className = "row-right";
      var timeEl = document.createElement("span");
      timeEl.className = "vm-time";
      timeEl.textContent = formatTimestamp(log.timestamp);
      right.appendChild(timeEl);

      row.appendChild(left);
      row.appendChild(right);
      els.blockedLogsList.appendChild(row);
    });
  }

  function openContactDetail(contactId) {
    state.activeContactId = contactId;
    renderContactDetail();
    els.contactDetailSheet.classList.remove("hidden");
  }

  function closeContactDetail() {
    state.activeContactId = null;
    if (els.contactDetailSheet) {
      els.contactDetailSheet.classList.add("hidden");
    }
  }

  function renderContactDetail() {
    if (!state.activeContactId) return;
    var contact = (state.meta.contacts || []).find(function (c) {
      return c.id === state.activeContactId;
    });
    if (!contact) {
      closeContactDetail();
      return;
    }

    var contactMsgs = getContactVoicemails(contact.id);
    var interaction = Storage.getInteraction(state.meta.interactions, contact.id);
    var sent = getCallerSentCount(contact.id);
    var isBlocked = Storage.isBlockedCaller(state.meta.blockedList, contact.id);
    var isUnwanted = Storage.isUnwantedCaller(state.meta.unwantedList, contact.id);

    els.contactDetailAvatar.textContent = Storage.getInitials(contact.name);
    els.contactDetailName.textContent = contact.name;
    els.contactDetailLabelBadge.textContent = getLabelDisplay(contact.label || "Personal");
    els.contactDetailPhone.textContent = contact.phone;

    if (contact.email) {
      els.contactDetailEmail.textContent = contact.email;
      els.contactDetailEmail.classList.remove("hidden");
    } else {
      els.contactDetailEmail.classList.add("hidden");
    }

    if (contact.notes) {
      els.contactDetailNotes.textContent = contact.notes;
      els.contactDetailNotes.classList.remove("hidden");
    } else {
      els.contactDetailNotes.classList.add("hidden");
    }

    els.contactDetailActiveBadge.className = getActiveBadgeClass(interaction);
    els.contactDetailActiveBadge.textContent = formatActiveStatusLocalized(interaction);

    els.contactDetailCountBadge.textContent =
      contactMsgs.length === 0
        ? t("noVoicemails")
        : t(contactMsgs.length === 1 ? "vmSingular" : "vmPlural", { n: contactMsgs.length });
    els.contactDetailCountBadge.className =
      "quota-tag" + (contactMsgs.length === 0 ? " empty-tag" : "");

    if (isBlocked) {
      els.contactDetailStatusBadge.className = "spam-badge";
      els.contactDetailStatusBadge.textContent = t("statusBlocked");
    } else if (isUnwanted) {
      els.contactDetailStatusBadge.className = "unwanted-badge";
      els.contactDetailStatusBadge.textContent = t("statusUnwanted");
    } else {
      els.contactDetailStatusBadge.className = "hidden";
      els.contactDetailStatusBadge.textContent = "";
    }

    els.contactDetailStats.textContent = t("statsLine", {
      ans: interaction.answered,
      miss: interaction.missed,
      sent: sent,
      max: Storage.MAX_MESSAGES_PER_USER
    });

    els.contactDetailUnwantedBtn.textContent = isUnwanted ? t("profileUnwantedRemove") : t("profileUnwantedAdd");
    els.contactDetailBlockBtn.textContent = isBlocked ? t("profileBlockRemove") : t("profileBlockAdd");

    els.contactDetailCallBtn.onclick = function () {
      placeRealCall(contact);
    };

    if (els.contactDetailFavoriteBtn) {
      var isFav = Boolean(contact.isFavorite);
      els.contactDetailFavoriteBtn.className = "profile-action-btn fav-btn" + (isFav ? " active" : "");
      els.contactDetailFavoriteBtn.setAttribute("aria-pressed", isFav ? "true" : "false");
      els.contactDetailFavoriteBtn.textContent = isFav ? t("profileFavActive") : t("profileFavAdd");
      els.contactDetailFavoriteBtn.onclick = async function () {
        contact.isFavorite = !contact.isFavorite;
        Storage.upsertContactMetadata(contact.id, contact.nativeId, {
          isFavorite: contact.isFavorite
        });
        await Storage.saveMeta(state.meta);
        renderAll();
        showToast(contact.isFavorite ? t("toastFavAdded") : t("toastFavRemoved"));
      };
    }

    els.contactDetailEditBtn.onclick = function () {
      openContactFormModal(contact);
    };

    els.contactDetailUnwantedBtn.onclick = function () {
      if (isUnwanted) {
        removeUnwantedNumber(contact.id, contact);
      } else {
        addNumberToUnwanted(contact.name, contact.phone);
      }
    };

    els.contactDetailBlockBtn.onclick = function () {
      if (isBlocked) {
        unblockBlockedNumber(contact.id, contact);
      } else {
        addNumberToBlocked(contact.name, contact.phone);
      }
    };

    els.contactDetailDeleteBtn.onclick = function () {
      openConfirmDeleteModal(contact);
    };

    els.contactDetailList.innerHTML = "";
    els.contactDetailEmpty.classList.toggle("hidden", contactMsgs.length > 0);
    contactMsgs.forEach(function (msg) {
      els.contactDetailList.appendChild(createVoicemailCard(msg, "contact"));
    });
  }

  function syncEmergencyBarUI(isEmergency) {
    var selected = Boolean(isEmergency);
    if (els.contactFormEmergencyToggle) {
      els.contactFormEmergencyToggle.checked = selected;
    }
    if (els.contactFormEmergencyBtn) {
      els.contactFormEmergencyBtn.classList.toggle("active", selected);
      els.contactFormEmergencyBtn.setAttribute("aria-pressed", selected ? "true" : "false");
      els.contactFormEmergencyBtn.textContent = selected ? t("emergencyBarAdded") : t("emergencyBarAdd");
    }
  }

  function openContactFormModal(contactToEdit) {
    var isEditing = Boolean(contactToEdit && contactToEdit.id);
    state.editingContactId = isEditing ? contactToEdit.id : null;
    els.contactFormTitle.textContent = isEditing ? t("editContactTitle") : t("newContactTitle");
    els.contactFormSubmitBtn.textContent = isEditing ? t("saveChangesBtn") : t("saveContactBtn");
    els.contactFormName.value = contactToEdit ? (contactToEdit.name || "") : "";
    els.contactFormPhone.value = contactToEdit ? (contactToEdit.phone || "") : "";
    els.contactFormEmail.value = contactToEdit ? (contactToEdit.email || "") : "";
    els.contactFormLabel.value = contactToEdit ? (contactToEdit.label || "Personal") : "Personal";
    els.contactFormNotes.value = contactToEdit ? (contactToEdit.notes || "") : "";
    syncEmergencyBarUI(Boolean(contactToEdit && contactToEdit.isEmergency));
    els.contactFormModal.classList.remove("hidden");
    els.contactFormName.focus();
  }

  function closeContactFormModal() {
    state.editingContactId = null;
    if (els.contactFormModal) {
      els.contactFormModal.classList.add("hidden");
    }
  }

  function openConfirmDeleteModal(contact) {
    state.pendingDeleteContactId = contact.id;
    els.confirmDeleteText.textContent = t("deleteConfirmMsg", {
      name: contact.name,
      phone: contact.phone
    });
    els.confirmDeleteModal.classList.remove("hidden");
  }

  function closeConfirmDeleteModal() {
    state.pendingDeleteContactId = null;
    if (els.confirmDeleteModal) {
      els.confirmDeleteModal.classList.add("hidden");
    }
  }

  function openConfirmClearHistoryModal() {
    if (!(state.meta.callHistory && state.meta.callHistory.length)) {
      showToast(t("toastHistoryEmpty"));
      return;
    }
    els.confirmClearHistoryModal.classList.remove("hidden");
  }

  function closeConfirmClearHistoryModal() {
    if (els.confirmClearHistoryModal) {
      els.confirmClearHistoryModal.classList.add("hidden");
    }
  }

  async function addNumberToBlocked(name, phone) {
    var norm = Storage.normalizeCallerId(phone);
    if (Storage.isBlockedCaller(state.meta.blockedList, norm)) {
      showToast(t("toastAlreadyBlocked"));
      return;
    }
    if (!state.meta.blockedList) state.meta.blockedList = [];
    // Keep Blocked and Unwanted mutually exclusive
    state.meta.unwantedList = (state.meta.unwantedList || []).filter(function (u) {
      return Storage.normalizeCallerId(u.id || u.phone) !== norm;
    });
    state.meta.blockedList.unshift({
      id: norm,
      name: String(name || "").trim() || phone,
      phone: phone,
      addedAt: Date.now()
    });
    var existingBlockedContact = findContactByNumber(norm);
    if (existingBlockedContact) {
      existingBlockedContact.isBlocked = true;
      existingBlockedContact.isUnwanted = false;
    }
    Storage.upsertContactMetadata(norm, existingBlockedContact && existingBlockedContact.nativeId, {
      isBlocked: true,
      isUnwanted: false
    });
    await Storage.saveMeta(state.meta);
    renderAll();
    showToast(t("toastBlocked", { name: name || phone }));
  }

  async function unblockBlockedNumber(id, itemMeta) {
    var norm = Storage.normalizeCallerId(id);
    state.meta.blockedList = (state.meta.blockedList || []).filter(function (b) {
      return Storage.normalizeCallerId(b.id || b.phone) !== norm;
    });
    var existingUnblockedContact = findContactByNumber(norm);
    if (existingUnblockedContact) {
      existingUnblockedContact.isBlocked = false;
    } else if (itemMeta && (itemMeta.phone || itemMeta.name)) {
      var restored = Storage.sanitizeContact({
        id: norm,
        name: itemMeta.name || itemMeta.phone,
        phone: itemMeta.phone || itemMeta.name,
        label: "Personal",
        isBlocked: false
      });
      state.meta.contacts.unshift(restored);
    }
    Storage.upsertContactMetadata(norm, existingUnblockedContact && existingUnblockedContact.nativeId, {
      isBlocked: false
    });
    await Storage.saveMeta(state.meta);
    renderAll();
    showToast(t("toastUnblocked", { name: (itemMeta && (itemMeta.name || itemMeta.phone)) || norm }));
  }

  async function addNumberToUnwanted(name, phone) {
    var norm = Storage.normalizeCallerId(phone);
    if (Storage.isUnwantedCaller(state.meta.unwantedList, norm)) {
      showToast(t("toastAlreadyUnwanted"));
      return;
    }
    // Keep Blocked and Unwanted mutually exclusive
    state.meta.blockedList = (state.meta.blockedList || []).filter(function (b) {
      return Storage.normalizeCallerId(b.id || b.phone) !== norm;
    });
    state.meta.unwantedList.unshift({
      id: norm,
      name: String(name || "").trim() || phone,
      phone: phone,
      addedAt: Date.now()
    });
    var existingUnwantedContact = findContactByNumber(norm);
    if (existingUnwantedContact) {
      existingUnwantedContact.isUnwanted = true;
      existingUnwantedContact.isBlocked = false;
    }
    Storage.upsertContactMetadata(norm, existingUnwantedContact && existingUnwantedContact.nativeId, {
      isUnwanted: true,
      isBlocked: false
    });
    await Storage.saveMeta(state.meta);
    renderAll();
    showToast(t("toastUnwantedAdded", { name: name || phone }));
  }

  async function removeUnwantedNumber(id, itemMeta) {
    var norm = Storage.normalizeCallerId(id);
    state.meta.unwantedList = (state.meta.unwantedList || []).filter(function (u) {
      return Storage.normalizeCallerId(u.id || u.phone) !== norm;
    });
    var existingRestoredContact = findContactByNumber(norm);
    if (existingRestoredContact) {
      existingRestoredContact.isUnwanted = false;
    } else if (itemMeta && (itemMeta.phone || itemMeta.name)) {
      var restored = Storage.sanitizeContact({
        id: norm,
        name: itemMeta.name || itemMeta.phone,
        phone: itemMeta.phone || itemMeta.name,
        label: "Personal",
        isUnwanted: false
      });
      state.meta.contacts.unshift(restored);
    }
    Storage.upsertContactMetadata(norm, existingRestoredContact && existingRestoredContact.nativeId, {
      isUnwanted: false
    });
    await Storage.saveMeta(state.meta);
    renderAll();
    showToast(t("toastUnwantedRemoved", { name: (itemMeta && (itemMeta.name || itemMeta.phone)) || norm }));
  }

  function renderSettings() {
    var s = state.meta.settings;
    els.autoBlockSpamToggle.checked = s.autoBlockSpam !== false;
    if (els.themeSelect) {
      els.themeSelect.value = s.theme || Storage.getSavedTheme();
    }
    updateNotificationStatusUi();
  }

  function renderAll() {
    renderQuotas();
    renderContacts();
    renderRecents();
    renderVoicemails();
    renderFavorites();
    renderBlockedTab();
    if (state.activeContactId) {
      renderContactDetail();
    }
  }

  async function markMessageRead(id) {
    var target = state.messages.find(function (m) {
      return m.id === id;
    });
    if (target && !target.read) {
      target.read = true;
      await Storage.saveMessage(target);
      renderQuotas();
    }
  }

  function toggleExpandVoicemail(id) {
    if (state.expandedMessageId === id) {
      state.expandedMessageId = null;
      if (state.playingMessageId === id) {
        audioPlayer.pause();
      }
    } else {
      state.expandedMessageId = id;
      markMessageRead(id);
    }
    renderAll();
  }

  function playVoicemail(id, forceStart) {
    var msg = state.messages.find(function (m) {
      return m.id === id;
    });
    if (!msg) return;
    AudioEngine.unlockAudioAndSpeech();
    markMessageRead(id);

    if (state.playingMessageId === id && !forceStart) {
      if (audioPlayer.paused) {
        audioPlayer.volume = 1.0;
        audioPlayer.play().catch(function () {
          showToast(t("toastTapPlayAgain"));
        });
      } else {
        audioPlayer.pause();
      }
      renderAll();
      return;
    }

    var url = getMessageAudioUrl(msg);
    if (!url) {
      showToast(t("toastAudioUnavailable"));
      return;
    }
    state.playingMessageId = id;
    audioPlayer.pause();
    audioPlayer.src = url;
    audioPlayer.volume = 1.0;
    audioPlayer.muted = false;
    audioPlayer.playbackRate = state.playbackRate;
    audioPlayer.load();
    audioPlayer.play().catch(function () {
      showToast(t("toastTapAllowAudio"));
    });
    renderAll();
  }

  function getFileExtensionFromMime(mime) {
    var m = String(mime || "").toLowerCase();
    if (m.indexOf("mp4") !== -1 || m.indexOf("m4a") !== -1) return "m4a";
    if (m.indexOf("ogg") !== -1) return "ogg";
    if (m.indexOf("wav") !== -1) return "wav";
    return "webm";
  }

  function buildExportFilename(msg) {
    var safeCaller = String(msg.callerName || "Caller")
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "") || "Caller";
    var d = new Date(msg.createdAt || Date.now());
    var dateStr =
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0") +
      "_" +
      String(d.getHours()).padStart(2, "0") +
      "-" +
      String(d.getMinutes()).padStart(2, "0");
    var ext = getFileExtensionFromMime(msg.blob && msg.blob.type);
    return "voicemail_" + safeCaller + "_" + dateStr + "." + ext;
  }

  function downloadBlobFile(blob, filename) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    global.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 2500);
  }

  function openExportModal(msgId) {
    var msg = state.messages.find(function (m) {
      return m.id === msgId;
    });
    if (!msg || !msg.blob) {
      showToast(t("toastAudioUnavailable"));
      return;
    }
    state.exportMessageId = msgId;
    var filename = buildExportFilename(msg);
    els.exportMetaSummary.textContent = msg.callerName + " • " + formatDuration(msg.durationSec) + " • " + filename;
    els.exportHelperTip.classList.add("hidden");
    els.exportHelperTip.textContent = "";
    els.exportModalOverlay.classList.remove("hidden");
  }

  function closeExportModal() {
    state.exportMessageId = null;
    if (els.exportModalOverlay) {
      els.exportModalOverlay.classList.add("hidden");
    }
  }

  function showExportTip(text) {
    els.exportHelperTip.textContent = text;
    els.exportHelperTip.classList.remove("hidden");
  }

  async function tryWebShareAudio(msg, filename, titleText) {
    if (!global.navigator || typeof global.navigator.share !== "function" || typeof global.File === "undefined") {
      return { status: "unsupported" };
    }
    var fileType = (msg.blob && msg.blob.type) || "audio/webm";
    var file = new global.File([msg.blob], filename, { type: fileType });
    if (global.navigator.canShare && !global.navigator.canShare({ files: [file] })) {
      return { status: "unsupported" };
    }
    try {
      await global.navigator.share({
        files: [file],
        title: titleText,
        text: t("shareText", { name: msg.callerName, dur: formatDuration(msg.durationSec) })
      });
      return { status: "shared" };
    } catch (err) {
      if (err && err.name === "AbortError") {
        return { status: "aborted" };
      }
      return { status: "unsupported" };
    }
  }

  async function handleExportSaveToFiles() {
    var msg = state.messages.find(function (m) {
      return m.id === state.exportMessageId;
    });
    if (!msg || !msg.blob) return;
    var filename = buildExportFilename(msg);
    downloadBlobFile(msg.blob, filename);
    showExportTip(t("tipSavedFile", { file: filename }));
    showToast(t("toastSavedFile", { file: filename }));
  }

  async function handleExportToDrive() {
    var msg = state.messages.find(function (m) {
      return m.id === state.exportMessageId;
    });
    if (!msg || !msg.blob) return;
    var filename = buildExportFilename(msg);
    var res = await tryWebShareAudio(msg, filename, t("shareDriveTitle"));
    if (res.status === "shared") {
      showToast(t("toastSharedDrive"));
      closeExportModal();
      return;
    }
    if (res.status === "aborted") return;

    downloadBlobFile(msg.blob, filename);
    global.open("https://drive.google.com/drive/my-drive", "_blank", "noopener,noreferrer");
    showExportTip(t("tipDriveDesktop", { file: filename }));
  }

  async function handleExportToRecorderApp() {
    var msg = state.messages.find(function (m) {
      return m.id === state.exportMessageId;
    });
    if (!msg || !msg.blob) return;
    var filename = buildExportFilename(msg);
    var res = await tryWebShareAudio(msg, filename, t("shareRecorderTitle"));
    if (res.status === "shared") {
      showToast(t("toastSharedAudioApp"));
      closeExportModal();
      return;
    }
    if (res.status === "aborted") return;

    downloadBlobFile(msg.blob, filename);
    showExportTip(t("tipRecorderDesktop", { file: filename }));
  }

  async function deleteVoicemail(id) {
    if (state.playingMessageId === id) {
      audioPlayer.pause();
      audioPlayer.removeAttribute("src");
      state.playingMessageId = null;
    }
    if (state.expandedMessageId === id) {
      state.expandedMessageId = null;
    }
    revokeMessageUrl(id);
    state.messages = state.messages.filter(function (m) {
      return m.id !== id;
    });
    await Storage.deleteMessage(id);
    Storage.syncStarredIds(state.messages);
    renderAll();
    showToast(t("toastVmDeleted", { count: state.messages.length, max: Storage.MAX_TOTAL_MESSAGES }));
  }

  async function logCallHistory(entry) {
    if (!state.meta.callHistory) state.meta.callHistory = [];
    var norm = Storage.normalizeCallerId(entry.callerId || entry.callerPhone);
    var saved = findContactByNumber(norm);
    state.meta.callHistory.unshift({
      id: "ch_" + Date.now() + "_" + Math.random().toString(16).slice(2, 6),
      callerId: norm,
      callerName: saved ? saved.name : (entry.callerName || entry.callerPhone),
      callerPhone: saved ? saved.phone : (entry.callerPhone || entry.callerId),
      timestamp: Date.now(),
      callType: entry.callType,
      durationSec: typeof entry.durationSec === "number" ? entry.durationSec : null,
      voicemailId: entry.voicemailId || null,
      detail: entry.detail || ""
    });
    if (state.meta.callHistory.length > 100) {
      state.meta.callHistory = state.meta.callHistory.slice(0, 100);
    }
    await Storage.saveMeta(state.meta);
  }

  async function placeRealCall(caller) {
    if (!caller) return;
    var normId = Storage.normalizeCallerId(caller.id || caller.phone);
    var phone = String(caller.phone || caller.id || "").trim();
    var telNum = phone.replace(/[^\d+*#]/g, "");
    if (!telNum) {
      showToast(t("toastNoValidNumber"));
      return;
    }

    if (!caller.isEmergency && Storage.isBlockedCaller(state.meta.blockedList, normId)) {
      showToast(t("toastBlockedCallPrevent"));
      return;
    }

    if (!caller.isEmergency) {
      try {
        await recordInteraction(normId, "answered");
        await logCallHistory({
          callerId: normId,
          callerName: caller.name || phone,
          callerPhone: phone,
          callType: "outgoing"
        });
        renderAll();
      } catch (_e) {}
    }

    global.location.href = "tel:" + telNum;
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"));
      });
    });

    audioPlayer.addEventListener("timeupdate", function () {
      if (!state.playingMessageId) return;
      var msg = state.messages.find(function (m) {
        return m.id === state.playingMessageId;
      });
      var formattedCur = formatDuration(audioPlayer.currentTime);
      document.querySelectorAll('[data-vm-cur-time="' + state.playingMessageId + '"]').forEach(function (el) {
        el.textContent = formattedCur;
      });
      var effectiveDur = (audioPlayer.duration && isFinite(audioPlayer.duration))
        ? audioPlayer.duration
        : (msg ? Math.max(1, msg.durationSec || 1) : 1);
      var ratio = Math.min(1, audioPlayer.currentTime / effectiveDur);
      document.querySelectorAll('[data-vm-card-id="' + state.playingMessageId + '"]').forEach(function (card) {
        var scrubber = card.querySelector(".vm-scrubber");
        if (scrubber) scrubber.value = String(Math.round(ratio * 100));
        var bars = card.querySelectorAll(".vm-wave-bar");
        bars.forEach(function (bar, idx) {
          bar.classList.toggle("played", idx / bars.length < ratio);
        });
      });
    });

    audioPlayer.addEventListener("ended", function () {
      state.playingMessageId = null;
      renderAll();
    });

    audioPlayer.addEventListener("error", function () {
      state.playingMessageId = null;
      renderAll();
      showToast(t("toastPlayError"));
    });

    if (els.langToggleBtn) {
      els.langToggleBtn.addEventListener("click", function () {
        var nextLang = state.lang === "hi" ? "en" : "hi";
        applyLanguage(nextLang);
      });
    }

    els.themeToggleBtn.addEventListener("click", async function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      await Storage.saveMeta(state.meta);
    });

    els.themeSelect.addEventListener("change", async function () {
      applyTheme(els.themeSelect.value);
      await Storage.saveMeta(state.meta);
    });

    els.enableNotifBtn.addEventListener("click", function () {
      if (!("Notification" in global)) {
        showToast(t("toastNotifUnsupported"));
        return;
      }
      if (global.Notification.permission === "granted") {
        showToast(t("toastNotifAlready"));
        return;
      }
      global.Notification.requestPermission().then(function (perm) {
        updateNotificationStatusUi();
        showToast(perm === "granted" ? t("toastNotifGranted") : t("toastNotifPerm", { perm: perm }));
      }).catch(function () {});
    });

    els.pushNotifTapBtn.addEventListener("click", function () {
      if (state.notifMessageId) {
        openVoicemailFromNotification(state.notifMessageId);
      } else {
        var target = state.notifTargetTab || "settings";
        hidePushBanner();
        switchTab(target);
        if (target === "settings" && els.blockedSectionBody && els.blockedSectionToggleBtn) {
          els.blockedSectionBody.classList.remove("hidden");
          els.blockedSectionToggleBtn.setAttribute("aria-expanded", "true");
          els.settingsBlockedSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
    });

    if (els.blockedSectionToggleBtn && els.blockedSectionBody) {
      els.blockedSectionToggleBtn.addEventListener("click", function () {
        var isHidden = els.blockedSectionBody.classList.toggle("hidden");
        els.blockedSectionToggleBtn.setAttribute("aria-expanded", isHidden ? "false" : "true");
      });
    }

    if (els.unwantedSectionToggleBtn && els.unwantedSectionBody) {
      els.unwantedSectionToggleBtn.addEventListener("click", function () {
        var isHidden = els.unwantedSectionBody.classList.toggle("hidden");
        els.unwantedSectionToggleBtn.setAttribute("aria-expanded", isHidden ? "false" : "true");
      });
    }

    els.pushNotifCloseBtn.addEventListener("click", function () {
      hidePushBanner();
    });

    // Contact Search & CRUD
    els.contactSearchInput.addEventListener("input", function () {
      state.contactSearchQuery = els.contactSearchInput.value;
      renderContacts();
    });

    if (els.alphaIndexBar) {
      var draggingAlpha = false;
      var lastAlphaLetter = "";

      var handleAlphaPointer = function (clientX, clientY, smooth) {
        var hit = document.elementFromPoint(clientX, clientY);
        if (!hit || !els.alphaIndexBar.contains(hit)) return;
        var btn = hit.closest ? hit.closest(".alpha-index-item") : hit;
        if (!btn) return;
        var letter = btn.getAttribute("data-index-letter");
        if (!letter || (draggingAlpha && letter === lastAlphaLetter)) return;
        lastAlphaLetter = letter;
        highlightAlphaLetter(letter, false);
        jumpToContactLetter(letter, smooth);
      };

      els.alphaIndexBar.addEventListener("pointerdown", function (e) {
        draggingAlpha = true;
        lastAlphaLetter = "";
        if (els.alphaIndexBar.setPointerCapture) {
          try { els.alphaIndexBar.setPointerCapture(e.pointerId); } catch (_err) {}
        }
        handleAlphaPointer(e.clientX, e.clientY, true);
      });

      els.alphaIndexBar.addEventListener("pointermove", function (e) {
        if (!draggingAlpha) return;
        handleAlphaPointer(e.clientX, e.clientY, false);
      });

      var endAlphaDrag = function () {
        if (!draggingAlpha) return;
        draggingAlpha = false;
        highlightAlphaLetter(lastAlphaLetter, true);
        lastAlphaLetter = "";
      };

      els.alphaIndexBar.addEventListener("pointerup", endAlphaDrag);
      els.alphaIndexBar.addEventListener("pointercancel", endAlphaDrag);
      els.alphaIndexBar.addEventListener("click", function (e) {
        if (e.detail !== 0) return;
        var btn = e.target && e.target.closest ? e.target.closest(".alpha-index-item") : null;
        if (!btn) return;
        var letter = btn.getAttribute("data-index-letter");
        if (!letter) return;
        highlightAlphaLetter(letter, true);
        jumpToContactLetter(letter, true);
      });
    }

    if (els.emergencyToggleBtn) {
      els.emergencyToggleBtn.addEventListener("click", function () {
        if ((state.contactSearchQuery || "").trim()) return;
        state.emergencyExpanded = !state.emergencyExpanded;
        renderEmergencySection("");
      });
    }

    // Contacts Floating Dialpad Popup
    var dialpadFab = els["dialpad-fab"];
    var dialpadPopup = els["dialpad-popup"];
    var dialpadClose = els["dialpad-close"];
    var dialInput = els["dial-input"];

    function setDialpadOpen(open) {
      if (!dialpadPopup || !dialpadFab) return;
      dialpadPopup.classList.toggle("open", open);
      dialpadPopup.setAttribute("aria-hidden", open ? "false" : "true");
      dialpadFab.setAttribute("aria-expanded", open ? "true" : "false");
    }

    if (dialpadFab && dialpadPopup) {
      dialpadFab.addEventListener("click", function () {
        setDialpadOpen(!dialpadPopup.classList.contains("open"));
      });
    }

    if (dialpadClose) {
      dialpadClose.addEventListener("click", function () {
        setDialpadOpen(false);
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && dialpadPopup && dialpadPopup.classList.contains("open")) {
        setDialpadOpen(false);
      }
    });

    if (dialpadPopup && dialInput) {
      dialpadPopup.querySelectorAll(".dial-key").forEach(function (btn) {
        btn.addEventListener("click", function () {
          dialInput.value += btn.dataset.val;
        });
      });

      if (els["dial-backspace"]) {
        els["dial-backspace"].addEventListener("click", function () {
          dialInput.value = dialInput.value.slice(0, -1);
        });
      }

      if (els["dial-call-btn"]) {
        els["dial-call-btn"].addEventListener("click", function () {
          var num = dialInput.value.replace(/[^\d+*#]/g, "");
          if (!num) return;
          // Opens your phone's real dialer prefilled with the number (no extra permission needed)
          global.location.href = "tel:" + num;
        });
      }
    }

    els.emptyAddContactBtn.addEventListener("click", function () {
      openContactFormModal(null);
    });

    els.contactFormCancelBtn.addEventListener("click", closeContactFormModal);
    els.contactFormBackBtn.addEventListener("click", closeContactFormModal);
    els.contactFormModal.addEventListener("click", function (e) {
      if (e.target === els.contactFormModal) closeContactFormModal();
    });

    if (els.contactFormEmergencyBtn) {
      els.contactFormEmergencyBtn.addEventListener("click", function () {
        var current = Boolean(els.contactFormEmergencyToggle && els.contactFormEmergencyToggle.checked);
        syncEmergencyBarUI(!current);
      });
    }

    els.contactModalForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var name = els.contactFormName.value.trim();
      var phone = els.contactFormPhone.value.trim();
      var email = els.contactFormEmail.value.trim();
      var label = els.contactFormLabel.value;
      var notes = els.contactFormNotes.value.trim();
      var isEmergency = Boolean(els.contactFormEmergencyToggle && els.contactFormEmergencyToggle.checked);
      if (!name || !phone) return;

      var newId = Storage.normalizeCallerId(phone);
      var contactsPlugin = Storage.getNativeContactsPlugin();

      if (state.editingContactId) {
        var oldId = state.editingContactId;
        var conflict = state.meta.contacts.some(function (c) {
          return c.id === newId && c.id !== oldId;
        });
        if (conflict) {
          showToast(t("toastDuplicatePhone"));
          return;
        }
        var existingContact = state.meta.contacts.find(function (c) {
          return c.id === oldId;
        });
        var nativeId = existingContact ? String(existingContact.nativeId || "") : "";
        var nativeSaveWarn = false;

        if (contactsPlugin && typeof contactsPlugin.save === "function") {
          try {
            var updatedNative = await contactsPlugin.save({
              contact: Storage.buildNativeContactPayload(
                { name: name, phone: phone, email: email, label: label, notes: notes },
                nativeId
              )
            });
            if (updatedNative && updatedNative.id) {
              nativeId = String(updatedNative.id);
            }
          } catch (_saveErr) {
            nativeSaveWarn = true;
          }
        }

        var preservedFavorite = Boolean(existingContact && existingContact.isFavorite);
        var preservedBlocked = Boolean(
          (existingContact && existingContact.isBlocked) ||
          Storage.isBlockedCaller(state.meta.blockedList, oldId)
        );
        var preservedUnwanted = Boolean(
          !preservedBlocked && (
            (existingContact && existingContact.isUnwanted) ||
            Storage.isUnwantedCaller(state.meta.unwantedList, oldId)
          )
        );

        state.meta.contacts = state.meta.contacts.map(function (c) {
          if (c.id !== oldId) return c;
          return Storage.sanitizeContact({
            id: newId,
            nativeId: nativeId,
            name: name,
            phone: phone,
            email: email,
            label: label,
            notes: notes,
            isEmergency: isEmergency,
            isFavorite: preservedFavorite,
            isBlocked: preservedBlocked,
            isUnwanted: preservedUnwanted,
            builtIn: Boolean(c.builtIn),
            createdAt: c.createdAt
          });
        });

        if (oldId !== newId) {
          Storage.removeContactMetadata(oldId, "");
          if (state.meta.senderCounts && state.meta.senderCounts[oldId]) {
            state.meta.senderCounts[newId] =
              (state.meta.senderCounts[newId] || 0) + state.meta.senderCounts[oldId];
            delete state.meta.senderCounts[oldId];
          }
          if (state.meta.interactions && state.meta.interactions[oldId]) {
            state.meta.interactions[newId] = state.meta.interactions[oldId];
            delete state.meta.interactions[oldId];
          }
          state.meta.blockedList = (state.meta.blockedList || []).map(function (b) {
            return Storage.normalizeCallerId(b.id || b.phone) === oldId
              ? Object.assign({}, b, { id: newId, name: name, phone: phone })
              : b;
          });
          state.meta.unwantedList = (state.meta.unwantedList || []).map(function (u) {
            return Storage.normalizeCallerId(u.id || u.phone) === oldId
              ? Object.assign({}, u, { id: newId, name: name, phone: phone })
              : u;
          });
          if (state.activeContactId === oldId) state.activeContactId = newId;
        }

        Storage.upsertContactMetadata(newId, nativeId, {
          isEmergency: isEmergency,
          isFavorite: preservedFavorite,
          isBlocked: preservedBlocked,
          isUnwanted: preservedUnwanted,
          notes: notes
        });

        await Storage.saveMeta(state.meta);
        closeContactFormModal();
        renderAll();
        showToast(
          nativeSaveWarn
            ? t("toastUpdatedLocal")
            : t("toastUpdated", { name: name })
        );
      } else {
        var exists = state.meta.contacts.some(function (c) {
          return c.id === newId;
        });
        if (exists) {
          showToast(t("toastContactExists"));
          return;
        }
        var createdNativeId = "";
        var createdNativeWarn = false;
        if (contactsPlugin && typeof contactsPlugin.save === "function") {
          try {
            var createdNative = await contactsPlugin.save({
              contact: Storage.buildNativeContactPayload(
                { name: name, phone: phone, email: email, label: label, notes: notes },
                ""
              )
            });
            if (createdNative && createdNative.id) {
              createdNativeId = String(createdNative.id);
            }
          } catch (_createErr) {
            createdNativeWarn = true;
          }
        }
        var created = Storage.sanitizeContact({
          id: newId,
          nativeId: createdNativeId,
          name: name,
          phone: phone,
          email: email,
          label: label,
          notes: notes,
          isEmergency: isEmergency,
          isFavorite: false,
          isBlocked: false,
          isUnwanted: false,
          builtIn: false,
          createdAt: Date.now()
        });
        Storage.upsertContactMetadata(newId, createdNativeId, {
          isEmergency: isEmergency,
          isFavorite: false,
          isBlocked: false,
          isUnwanted: false,
          notes: notes
        });
        state.meta.contacts.unshift(created);
        await Storage.saveMeta(state.meta);
        closeContactFormModal();
        renderAll();
        showToast(
          createdNativeWarn
            ? t("toastSavedLocal")
            : t("toastSaved", { name: name })
        );
      }
    });

    els.cancelDeleteBtn.addEventListener("click", closeConfirmDeleteModal);
    els.confirmDeleteModal.addEventListener("click", function (e) {
      if (e.target === els.confirmDeleteModal) closeConfirmDeleteModal();
    });
    els.confirmDeleteBtn.addEventListener("click", async function () {
      var delId = state.pendingDeleteContactId;
      if (!delId) return;
      var removed = (state.meta.contacts || []).find(function (c) {
        return c.id === delId;
      });
      var contactsPlugin = Storage.getNativeContactsPlugin();
      var nativeDeleteWarn = false;
      if (removed && removed.nativeId && contactsPlugin && typeof contactsPlugin.remove === "function") {
        try {
          await contactsPlugin.remove({ id: removed.nativeId });
        } catch (_delErr) {
          nativeDeleteWarn = true;
        }
      }
      Storage.removeContactMetadata(delId, removed && removed.nativeId);
      state.meta.contacts = (state.meta.contacts || []).filter(function (c) {
        return c.id !== delId;
      });
      if (state.activeContactId === delId) {
        closeContactDetail();
      }
      closeConfirmDeleteModal();
      await Storage.saveMeta(state.meta);
      renderAll();
      showToast(
        nativeDeleteWarn
          ? t("toastDeletedLocal")
          : (removed ? t("toastDeletedName", { name: removed.name }) : t("toastDeleted"))
      );
    });

    els.closeContactDetailBtn.addEventListener("click", closeContactDetail);

    // Recents filter pills & Clear History
    if (els.recentsFilterBar) {
      els.recentsFilterBar.querySelectorAll(".filter-pill").forEach(function (pill) {
        pill.addEventListener("click", function () {
          state.recentsFilter = pill.getAttribute("data-filter") || "all";
          renderRecents();
        });
      });
    }

    els.clearHistoryBtn.addEventListener("click", openConfirmClearHistoryModal);
    els.cancelClearHistoryBtn.addEventListener("click", closeConfirmClearHistoryModal);
    els.confirmClearHistoryModal.addEventListener("click", function (e) {
      if (e.target === els.confirmClearHistoryModal) closeConfirmClearHistoryModal();
    });
    els.confirmClearHistoryBtn.addEventListener("click", async function () {
      state.meta.callHistory = [];
      closeConfirmClearHistoryModal();
      await Storage.saveMeta(state.meta);
      renderRecents();
      showToast(t("toastHistoryCleared"));
    });
    els.closeExportModalBtn.addEventListener("click", closeExportModal);
    els.exportModalOverlay.addEventListener("click", function (e) {
      if (e.target === els.exportModalOverlay) closeExportModal();
    });
    els.exportFilesBtn.addEventListener("click", handleExportSaveToFiles);
    els.exportDriveBtn.addEventListener("click", handleExportToDrive);
    els.exportRecorderBtn.addEventListener("click", handleExportToRecorderApp);

    // Blocked Contacts & Unwanted List Actions
    els.addBlockedForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var name = els.blockedNameInput.value.trim();
      var phone = els.blockedPhoneInput.value.trim();
      if (!phone) return;
      await addNumberToBlocked(name || phone, phone);
      els.addBlockedForm.reset();
    });

    els.addUnwantedForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var name = els.unwantedNameInput.value.trim();
      var phone = els.unwantedPhoneInput.value.trim();
      if (!phone) return;
      await addNumberToUnwanted(name || phone, phone);
      els.addUnwantedForm.reset();
    });

    els.clearBlockedLogsBtn.addEventListener("click", async function () {
      state.meta.blockedLogs = [];
      await Storage.saveMeta(state.meta);
      renderAll();
      showToast(t("toastLogsCleared"));
    });

    // Voicemail Tab Actions
    els.clearReadBtn.addEventListener("click", async function () {
      var changed = false;
      for (var i = 0; i < state.messages.length; i++) {
        if (!state.messages[i].read) {
          state.messages[i].read = true;
          await Storage.saveMessage(state.messages[i]);
          changed = true;
        }
      }
      if (changed) {
        renderAll();
        showToast(t("toastAllHeard"));
      }
    });

    // Settings bindings
    els.autoBlockSpamToggle.addEventListener("change", async function () {
      state.meta.settings.autoBlockSpam = els.autoBlockSpamToggle.checked;
      await Storage.saveMeta(state.meta);
    });

    async function handleResetAll() {
      audioPlayer.pause();
      audioPlayer.removeAttribute("src");
      Object.keys(state.objectUrls).forEach(revokeMessageUrl);
      state.playingMessageId = null;
      state.expandedMessageId = null;
      closeContactDetail();
      closeExportModal();
      closeContactFormModal();
      closeConfirmDeleteModal();
      closeConfirmClearHistoryModal();
      hidePushBanner();

      var fresh = await Storage.resetAll();
      state.messages = fresh.messages;
      state.meta = fresh.meta;
      state.meta.contacts = sortContactsList(state.meta.contacts);
      renderSettings();
      renderAll();
      showToast(t("toastAllReset"));
    }

    els.resetAllDataBtn.addEventListener("click", handleResetAll);
  }

  async function syncContactsFromDevice() {
    var contactsPlugin = Storage.getNativeContactsPlugin();
    if (!contactsPlugin) return;
    try {
      var res = await contactsPlugin.find({ fields: ["*"], multiple: true });
      var deviceContacts = res && Array.isArray(res.contacts) ? res.contacts : [];
      var merged = Storage.mergeNativeContacts(deviceContacts, state.meta);
      state.meta.contacts = merged.contacts;
      state.meta.blockedList = merged.blockedList;
      state.meta.unwantedList = merged.unwantedList;
      await Storage.saveMeta(state.meta);
      renderAll();
    } catch (err) {
      var code = err && err.code ? String(err.code) : "";
      if (code === "OS-PLUG-CONT-0020") {
        showToast(t("toastContactsDenied"));
      }
    }
  }

  async function init() {
    cacheElements();
    updateStatusClock();
    global.setInterval(updateStatusClock, 15000);

    var loaded = await Storage.initStorage();
    state.messages = loaded.messages;
    state.meta = loaded.meta;
    state.meta.contacts = sortContactsList(state.meta.contacts);

    applyLanguage(Storage.getSavedLanguage());
    renderSettings();
    bindEvents();

    // On native Android/iOS, sync real device contacts (graceful localStorage fallback on web)
    await syncContactsFromDevice();

    if ("serviceWorker" in navigator && (global.location.protocol === "http:" || global.location.protocol === "https:")) {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
