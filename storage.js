(function (global) {
  "use strict";

  var MAX_MESSAGES_PER_USER = 2;
  var MAX_TOTAL_MESSAGES = 10;
  var DB_NAME = "iphone_voicemail_db";
  var DB_VERSION = 1;
  var STORE_MESSAGES = "messages";
  var STORE_META = "meta";
  var META_KEY = "app_state_v1";

  var THEME_STORAGE_KEY = "voicemail_theme_v1";
  var LANG_STORAGE_KEY = "contacts_guide_lang_v1";
  var STARRED_STORAGE_KEY = "voicemail_starred_ids_v1";
  var CONTACTS_STORAGE_KEY = "voicemail_contacts_v2";
  var INTERACTIONS_STORAGE_KEY = "voicemail_interactions_v1";
  var UNWANTED_STORAGE_KEY = "voicemail_unwanted_v1";
  var BLOCKED_LIST_STORAGE_KEY = "voicemail_blocked_list_v1";
  var BLOCKED_LOGS_STORAGE_KEY = "voicemail_blocked_logs_v1";
  var CALL_HISTORY_STORAGE_KEY = "voicemail_call_history_v1";
  var CONTACT_METADATA_STORAGE_KEY = "voicemail_contact_meta_v1";
  var RESET_FLAG_KEY = "contacts_reset_v1";

  var DATA_KEYS_TO_CLEAR = [
    STARRED_STORAGE_KEY,
    CONTACTS_STORAGE_KEY,
    INTERACTIONS_STORAGE_KEY,
    UNWANTED_STORAGE_KEY,
    BLOCKED_LIST_STORAGE_KEY,
    BLOCKED_LOGS_STORAGE_KEY,
    CALL_HISTORY_STORAGE_KEY
  ];

  // Built-in India emergency & helpline contacts (rendered in dedicated collapsible Emergency mini-section)
  var EMERGENCY_CONTACTS = [
    {
      id: "112",
      name: "National Emergency (All-in-One)",
      phone: "112",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "100",
      name: "Police",
      phone: "100",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "101",
      name: "Fire Brigade",
      phone: "101",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "102",
      name: "Ambulance",
      phone: "102",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "108",
      name: "Medical Emergency / Ambulance",
      phone: "108",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1091",
      name: "Women Helpline",
      phone: "1091",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "181",
      name: "Women in Distress / Domestic Abuse",
      phone: "181",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1098",
      name: "Child Helpline",
      phone: "1098",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1930",
      name: "Cyber Crime Helpline",
      phone: "1930",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "14567",
      name: "Senior Citizen Helpline",
      phone: "14567",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1915",
      name: "National Consumer Helpline",
      phone: "1915",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "139",
      name: "Railway Helpline / Enquiry",
      phone: "139",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1033",
      name: "Road Accident / Highway Emergency",
      phone: "1033",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1906",
      name: "LPG Gas Leak Emergency",
      phone: "1906",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1070",
      name: "Disaster Management (State)",
      phone: "1070",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    },
    {
      id: "1077",
      name: "Disaster Management (District)",
      phone: "1077",
      email: "",
      label: "Emergency",
      notes: "Built-in India emergency & helpline number",
      isEmergency: true,
      builtIn: true
    }
  ];

  function stripBuiltInEmergencyContacts(list) {
    var emergencyIds = {};
    EMERGENCY_CONTACTS.forEach(function (ec) {
      emergencyIds[normalizeCallerId(ec.id || ec.phone)] = true;
    });
    return (list || []).filter(function (c) {
      if (!c) return false;
      var normId = normalizeCallerId(c.id || c.phone);
      return !(Boolean(c.isEmergency) && Boolean(c.builtIn) && emergencyIds[normId]);
    });
  }

  function needsOneTimeReset() {
    try {
      return Boolean(global.localStorage) && global.localStorage.getItem(RESET_FLAG_KEY) !== "true";
    } catch (_e) {
      return false;
    }
  }

  function clearStoredDataKeys() {
    try {
      if (!global.localStorage) return;
      DATA_KEYS_TO_CLEAR.forEach(function (key) {
        global.localStorage.removeItem(key);
      });
    } catch (_e) {}
  }

  function markOneTimeResetDone() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(RESET_FLAG_KEY, "true");
      }
    } catch (_e) {}
  }

  var COMMUNITY_SPAM_NUMBERS = [
    "18005559999",
    "18885550000",
    "19005550199",
    "18445551111"
  ];

  var SUSPICIOUS_PREFIXES = ["1900", "1800555", "1888555", "1844555", "0000"];

  var SPAM_KEYWORDS = [
    "spam",
    "scam",
    "telemarketer",
    "robocall",
    "warranty",
    "fraud",
    "phishing",
    "junk"
  ];

  var DEFAULT_SETTINGS = {
    autoBlockSpam: true,
    theme: "light"
  };

  function lsGetJson(key, fallback) {
    try {
      if (!global.localStorage) return fallback;
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function lsSetJson(key, value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (_e) {}
  }

  function getSavedTheme() {
    try {
      var saved = global.localStorage && global.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch (_e) {}
    return "light";
  }

  function saveTheme(theme) {
    var val = theme === "dark" ? "dark" : "light";
    try {
      if (global.localStorage) {
        global.localStorage.setItem(THEME_STORAGE_KEY, val);
      }
    } catch (_e) {}
    return val;
  }

  function getSavedLanguage() {
    try {
      var saved = global.localStorage && global.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "hi" || saved === "en") return saved;
    } catch (_e) {}
    return "en";
  }

  function saveLanguage(lang) {
    var val = lang === "hi" ? "hi" : "en";
    try {
      if (global.localStorage) {
        global.localStorage.setItem(LANG_STORAGE_KEY, val);
      }
    } catch (_e) {}
    return val;
  }

  function syncStarredIds(messages) {
    var map = {};
    (messages || []).forEach(function (m) {
      if (m && m.starred) {
        map[m.id] = true;
      }
    });
    lsSetJson(STARRED_STORAGE_KEY, map);
  }

  function normalizeCallerId(phoneOrId) {
    var raw = String(phoneOrId || "").trim();
    var digits = raw.replace(/\D/g, "");
    if (digits.length >= 4) {
      return digits;
    }
    return raw.toLowerCase() || "unknown";
  }

  function getInitials(name) {
    var parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getContactLetterGroup(name) {
    var trimmed = String(name || "").trim();
    if (!trimmed) return "#";
    var ch = trimmed.charAt(0).toUpperCase();
    return /^[A-Z]$/.test(ch) ? ch : "#";
  }

  function sortContactsAlphabetically(contacts) {
    return (contacts || []).slice().sort(function (a, b) {
      var nameA = String((a && a.name) || "").trim();
      var nameB = String((b && b.name) || "").trim();
      var groupA = getContactLetterGroup(nameA);
      var groupB = getContactLetterGroup(nameB);
      if (groupA !== groupB) {
        if (groupA === "#") return 1;
        if (groupB === "#") return -1;
        return groupA.localeCompare(groupB);
      }
      return nameA.localeCompare(nameB, undefined, { sensitivity: "base" });
    });
  }

  function sanitizeContact(c) {
    var phone = String((c && c.phone) || "").trim();
    var id = normalizeCallerId((c && c.id) || phone);
    var label = c && (
      c.label === "Work" ||
      c.label === "Personal" ||
      c.label === "Other" ||
      c.label === "Emergency"
    )
      ? c.label
      : "Personal";
    return {
      id: id,
      nativeId: String((c && c.nativeId) || "").trim(),
      name: String((c && c.name) || "Unknown").trim(),
      phone: phone || id,
      email: String((c && c.email) || "").trim(),
      label: label,
      notes: String((c && c.notes) || "").trim(),
      isEmergency: Boolean(c && c.isEmergency),
      isFavorite: Boolean(c && c.isFavorite),
      isBlocked: Boolean(c && c.isBlocked),
      isUnwanted: Boolean(c && c.isUnwanted),
      builtIn: Boolean(c && c.builtIn),
      createdAt: Number((c && c.createdAt) || Date.now())
    };
  }

  function loadContactMetadata() {
    var raw = lsGetJson(CONTACT_METADATA_STORAGE_KEY, {});
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  }

  function saveContactMetadata(map) {
    lsSetJson(CONTACT_METADATA_STORAGE_KEY, map && typeof map === "object" ? map : {});
  }

  function getContactMetadataEntry(map, normId, nativeId) {
    var store = map && typeof map === "object" ? map : {};
    var nativeKey = nativeId ? "native:" + String(nativeId).trim() : "";
    if (normId && store[normId]) return store[normId];
    if (nativeKey && store[nativeKey]) return store[nativeKey];
    if (normId && /^\d{10,}$/.test(normId)) {
      var tail = normId.slice(-10);
      if (store[tail]) return store[tail];
      var keys = Object.keys(store);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (/^\d{10,}$/.test(k) && k.slice(-10) === tail) {
          return store[k];
        }
      }
    }
    return null;
  }

  function upsertContactMetadata(normId, nativeId, patch) {
    var store = loadContactMetadata();
    var idKey = normId ? normalizeCallerId(normId) : "";
    var nativeKey = nativeId ? "native:" + String(nativeId).trim() : "";
    var existing = getContactMetadataEntry(store, idKey, nativeId) || {};
    var next = {
      isEmergency: typeof patch.isEmergency === "boolean" ? patch.isEmergency : Boolean(existing.isEmergency),
      isFavorite: typeof patch.isFavorite === "boolean" ? patch.isFavorite : Boolean(existing.isFavorite),
      isBlocked: typeof patch.isBlocked === "boolean" ? patch.isBlocked : Boolean(existing.isBlocked),
      isUnwanted: typeof patch.isUnwanted === "boolean" ? patch.isUnwanted : Boolean(existing.isUnwanted),
      notes: typeof patch.notes === "string" ? patch.notes : String(existing.notes || ""),
      updatedAt: Date.now()
    };
    if (idKey) store[idKey] = next;
    if (nativeKey) store[nativeKey] = next;
    saveContactMetadata(store);
    return next;
  }

  function removeContactMetadata(normId, nativeId) {
    var store = loadContactMetadata();
    var idKey = normId ? normalizeCallerId(normId) : "";
    var nativeKey = nativeId ? "native:" + String(nativeId).trim() : "";
    if (idKey && store[idKey]) delete store[idKey];
    if (nativeKey && store[nativeKey]) delete store[nativeKey];
    saveContactMetadata(store);
  }

  function getNativeContactsPlugin() {
    var cap = global.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) {
      return null;
    }
    var plugins = cap.Plugins || {};
    var plugin = plugins.Contacts || null;
    if (!plugin || typeof plugin.find !== "function") {
      return null;
    }
    return plugin;
  }

  function mapNativePhoneLabel(typeStr) {
    var lower = String(typeStr || "").toLowerCase();
    if (lower.indexOf("work") !== -1) return "Work";
    if (lower.indexOf("other") !== -1) return "Other";
    return "Personal";
  }

  function pickPreferredField(fields) {
    if (!Array.isArray(fields) || fields.length === 0) return null;
    for (var i = 0; i < fields.length; i++) {
      if (fields[i] && fields[i].pref && String(fields[i].value || "").trim()) {
        return fields[i];
      }
    }
    for (var j = 0; j < fields.length; j++) {
      if (fields[j] && String(fields[j].value || "").trim()) {
        return fields[j];
      }
    }
    return null;
  }

  function buildNativeContactPayload(contactData, nativeId) {
    var cleanName = String((contactData && contactData.name) || "").trim();
    var parts = cleanName.split(/\s+/).filter(Boolean);
    var givenName = parts[0] || cleanName;
    var familyName = parts.length > 1 ? parts.slice(1).join(" ") : "";
    var label = (contactData && contactData.label) || "Personal";
    var phoneType = label === "Work" ? "work" : label === "Other" ? "other" : "mobile";
    var emailVal = String((contactData && contactData.email) || "").trim();
    var payload = {
      displayName: cleanName,
      name: {
        formatted: cleanName,
        givenName: givenName,
        familyName: familyName
      },
      phoneNumbers: [
        {
          type: phoneType,
          value: String((contactData && contactData.phone) || "").trim(),
          pref: true
        }
      ],
      emails: emailVal ? [{ type: phoneType, value: emailVal, pref: true }] : [],
      note: String((contactData && contactData.notes) || "").trim()
    };
    if (nativeId) {
      payload.id = String(nativeId);
    }
    return payload;
  }

  function mergeNativeContacts(deviceContacts, meta) {
    var metaStore = loadContactMetadata();
    var existingByNorm = {};
    var existingLocal = Array.isArray(meta && meta.contacts) ? meta.contacts : [];
    existingLocal.forEach(function (lc) {
      if (!lc) return;
      var nid = normalizeCallerId(lc.id || lc.phone);
      existingByNorm[nid] = lc;
    });

    var blockedList = Array.isArray(meta && meta.blockedList) ? meta.blockedList : [];
    var unwantedList = Array.isArray(meta && meta.unwantedList) ? meta.unwantedList : [];
    var mergedByNorm = {};

    (deviceContacts || []).forEach(function (dc) {
      if (!dc) return;
      var primaryPhone = pickPreferredField(dc.phoneNumbers);
      var phone = primaryPhone ? String(primaryPhone.value || "").trim() : "";
      if (!phone) return;

      var normId = normalizeCallerId(phone);
      var nativeId = String(dc.id || "").trim();
      var primaryEmail = pickPreferredField(dc.emails);
      var email = primaryEmail ? String(primaryEmail.value || "").trim() : "";

      var structuredName = "";
      if (dc.name) {
        structuredName =
          String(dc.name.formatted || "").trim() ||
          [dc.name.givenName, dc.name.middleName, dc.name.familyName]
            .filter(Boolean)
            .join(" ")
            .trim();
      }
      var displayName =
        String(dc.displayName || "").trim() ||
        structuredName ||
        String(dc.nickname || "").trim() ||
        phone;

      var prevLocal = existingByNorm[normId] || null;
      var appMeta = getContactMetadataEntry(metaStore, normId, nativeId) || {};
      var isEmergency =
        typeof appMeta.isEmergency === "boolean"
          ? appMeta.isEmergency
          : Boolean(prevLocal && prevLocal.isEmergency);
      var isFavorite =
        typeof appMeta.isFavorite === "boolean"
          ? appMeta.isFavorite
          : Boolean(prevLocal && prevLocal.isFavorite);
      var isBlocked = Boolean(
        appMeta.isBlocked ||
        (prevLocal && prevLocal.isBlocked) ||
        isBlockedCaller(blockedList, normId)
      );
      var isUnwanted = Boolean(
        !isBlocked && (
          appMeta.isUnwanted ||
          (prevLocal && prevLocal.isUnwanted) ||
          isUnwantedCaller(unwantedList, normId)
        )
      );
      var noteVal =
        typeof appMeta.notes === "string" && appMeta.notes
          ? appMeta.notes
          : (prevLocal && prevLocal.notes ? prevLocal.notes : String(dc.note || "").trim());

      var merged = sanitizeContact({
        id: normId,
        nativeId: nativeId,
        name: displayName,
        phone: phone,
        email: email,
        label: mapNativePhoneLabel(primaryPhone.type),
        notes: noteVal,
        isEmergency: isEmergency,
        isFavorite: isFavorite,
        isBlocked: isBlocked,
        isUnwanted: isUnwanted,
        builtIn: false,
        createdAt: prevLocal ? prevLocal.createdAt : Date.now()
      });

      // Keep app-only metadata map updated for both normalized phone ID and native ID
      upsertContactMetadata(normId, nativeId, {
        isEmergency: merged.isEmergency,
        isFavorite: merged.isFavorite,
        isBlocked: merged.isBlocked,
        isUnwanted: merged.isUnwanted,
        notes: merged.notes
      });

      // Ensure blocked/unwanted arrays reflect preserved app flags
      if (merged.isBlocked && !isBlockedCaller(blockedList, normId)) {
        blockedList.push({ id: normId, name: merged.name, phone: merged.phone, addedAt: Date.now() });
      }
      if (merged.isUnwanted && !isUnwantedCaller(unwantedList, normId)) {
        unwantedList.push({ id: normId, name: merged.name, phone: merged.phone, addedAt: Date.now() });
      }

      if (!mergedByNorm[normId] || (merged.nativeId && !mergedByNorm[normId].nativeId)) {
        mergedByNorm[normId] = merged;
      }
    });

    // Preserve any local-only contacts that have no nativeId (e.g. created offline or before sync)
    existingLocal.forEach(function (lc) {
      if (!lc || lc.nativeId) return;
      var nid = normalizeCallerId(lc.id || lc.phone);
      if (!mergedByNorm[nid]) {
        var appMeta = getContactMetadataEntry(metaStore, nid, "") || {};
        mergedByNorm[nid] = sanitizeContact(Object.assign({}, lc, {
          isEmergency: typeof appMeta.isEmergency === "boolean" ? appMeta.isEmergency : Boolean(lc.isEmergency),
          isFavorite: typeof appMeta.isFavorite === "boolean" ? appMeta.isFavorite : Boolean(lc.isFavorite),
          isBlocked: Boolean(appMeta.isBlocked || lc.isBlocked || isBlockedCaller(blockedList, nid)),
          isUnwanted: Boolean(!appMeta.isBlocked && (appMeta.isUnwanted || lc.isUnwanted || isUnwantedCaller(unwantedList, nid)))
        }));
      }
    });

    var result = Object.keys(mergedByNorm).map(function (k) {
      return mergedByNorm[k];
    });
    return {
      contacts: sortContactsAlphabetically(result),
      blockedList: blockedList,
      unwantedList: unwantedList
    };
  }

  function cloneDefaults() {
    return {
      contacts: [],
      emergencySplitV1: true,
      senderCounts: {},
      interactions: {},
      unwantedList: [],
      blockedList: [],
      blockedLogs: [],
      callHistory: [],
      recents: [],
      settings: Object.assign({}, DEFAULT_SETTINGS)
    };
  }

  function getInteraction(interactions, callerId) {
    var norm = normalizeCallerId(callerId);
    var rec = interactions && interactions[norm];
    if (!rec) {
      return { conversations: 0, answered: 0, missed: 0, blocked: 0, lastSeenAt: 0 };
    }
    return {
      conversations: Number(rec.conversations || 0),
      answered: Number(rec.answered || 0),
      missed: Number(rec.missed || 0),
      blocked: Number(rec.blocked || 0),
      lastSeenAt: Number(rec.lastSeenAt || 0)
    };
  }

  function formatActiveStatus(interaction) {
    var info = interaction || { conversations: 0, missed: 0 };
    if (info.conversations > 0) {
      return (
        "Active • " +
        info.conversations +
        (info.conversations === 1 ? " conversation" : " conversations")
      );
    }
    if (info.missed > 0) {
      return "Missed " + info.missed + "x";
    }
    return "First-time caller";
  }

  function isUnwantedCaller(unwantedList, callerId) {
    var norm = normalizeCallerId(callerId);
    return (unwantedList || []).some(function (entry) {
      return normalizeCallerId(entry.id || entry.phone) === norm;
    });
  }

  function isBlockedCaller(blockedList, callerId) {
    var norm = normalizeCallerId(callerId);
    return (blockedList || []).some(function (entry) {
      return normalizeCallerId(entry.id || entry.phone) === norm;
    });
  }

  function detectSpamCaller(caller, interactions) {
    var norm = normalizeCallerId((caller && (caller.id || caller.phone)) || "");
    var nameLower = String((caller && caller.name) || "").toLowerCase();
    var reasons = [];

    if (COMMUNITY_SPAM_NUMBERS.indexOf(norm) !== -1) {
      reasons.push("Community-flagged spam number");
    }

    for (var i = 0; i < SUSPICIOUS_PREFIXES.length; i++) {
      if (norm.indexOf(SUSPICIOUS_PREFIXES[i]) === 0) {
        reasons.push("Suspicious toll/premium prefix");
        break;
      }
    }

    if (/(\d)\1{4,}/.test(norm) || /(012345|123456|234567|987654|876543)/.test(norm)) {
      reasons.push("Repeated or sequential digit pattern");
    }

    for (var k = 0; k < SPAM_KEYWORDS.length; k++) {
      if (nameLower.indexOf(SPAM_KEYWORDS[k]) !== -1) {
        reasons.push("Suspicious caller ID label");
        break;
      }
    }

    var stats = getInteraction(interactions, norm);
    if (stats.missed >= 3 && (stats.answered === 0 || stats.missed / Math.max(1, stats.answered) >= 3)) {
      reasons.push("High unanswered-to-answered ratio (" + stats.missed + " missed)");
    }

    return {
      isSpam: reasons.length > 0,
      reasons: reasons,
      score: Math.min(100, reasons.length * 45)
    };
  }

  function checkQuota(messages, senderCounts, callerId) {
    var totalCount = Array.isArray(messages) ? messages.length : 0;
    var normalizedId = normalizeCallerId(callerId);
    var userSentCount = Number((senderCounts && senderCounts[normalizedId]) || 0);

    if (userSentCount >= MAX_MESSAGES_PER_USER) {
      return {
        allowed: false,
        reason: "USER_LIMIT",
        totalCount: totalCount,
        userSentCount: userSentCount,
        title: "2-Message Limit Reached",
        message:
          "Only 2 messages can be sent by 1 user. This caller has already sent " +
          userSentCount +
          " of " +
          MAX_MESSAGES_PER_USER +
          " allowed messages."
      };
    }

    if (totalCount >= MAX_TOTAL_MESSAGES) {
      return {
        allowed: false,
        reason: "MAILBOX_FULL",
        totalCount: totalCount,
        userSentCount: userSentCount,
        title: "Voicemail Box Full",
        message:
          "Up to " +
          MAX_TOTAL_MESSAGES +
          " voice messages can be recorded. Delete an existing voicemail to free space."
      };
    }

    return {
      allowed: true,
      reason: "OK",
      totalCount: totalCount,
      userSentCount: userSentCount
    };
  }

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      var req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (event) {
        var db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_MESSAGES)) {
          db.createObjectStore(STORE_MESSAGES, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
      };
      req.onsuccess = function () {
        resolve(req.result);
      };
      req.onerror = function () {
        reject(req.error || new Error("Failed to open IndexedDB"));
      };
    });
  }

  function idbGet(db, storeName, key) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readonly");
      var req = tx.objectStore(storeName).get(key);
      req.onsuccess = function () {
        resolve(req.result);
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
  }

  function idbGetAll(db, storeName) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readonly");
      var req = tx.objectStore(storeName).getAll();
      req.onsuccess = function () {
        resolve(req.result || []);
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
  }

  function idbPut(db, storeName, value, key) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite");
      var store = tx.objectStore(storeName);
      var req = typeof key === "undefined" ? store.put(value) : store.put(value, key);
      req.onsuccess = function () {
        resolve();
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
  }

  function idbDelete(db, storeName, key) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite");
      var req = tx.objectStore(storeName).delete(key);
      req.onsuccess = function () {
        resolve();
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
  }

  function idbClear(db, storeName) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite");
      var req = tx.objectStore(storeName).clear();
      req.onsuccess = function () {
        resolve();
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
  }

  var dbInstance = null;
  var memoryFallback = {
    messages: [],
    meta: cloneDefaults()
  };

  function syncMetaMirrors(meta) {
    lsSetJson(CONTACTS_STORAGE_KEY, meta.contacts || []);
    lsSetJson(INTERACTIONS_STORAGE_KEY, meta.interactions || {});
    lsSetJson(UNWANTED_STORAGE_KEY, meta.unwantedList || []);
    lsSetJson(BLOCKED_LIST_STORAGE_KEY, meta.blockedList || []);
    lsSetJson(BLOCKED_LOGS_STORAGE_KEY, meta.blockedLogs || []);
    lsSetJson(CALL_HISTORY_STORAGE_KEY, meta.callHistory || []);
  }

  async function initStorage() {
    var shouldReset = needsOneTimeReset();
    var currentTheme = getSavedTheme();
    try {
      dbInstance = await openDb();
      var defaults = cloneDefaults();

      if (shouldReset) {
        clearStoredDataKeys();
        await idbClear(dbInstance, STORE_MESSAGES);
        await idbClear(dbInstance, STORE_META);
        var freshReset = cloneDefaults();
        freshReset.settings.theme = currentTheme;
        await idbPut(dbInstance, STORE_META, freshReset, META_KEY);
        memoryFallback = { messages: [], meta: freshReset };
        markOneTimeResetDone();
        return { messages: [], meta: freshReset };
      }

      var meta = await idbGet(dbInstance, STORE_META, META_KEY);
      var messages = await idbGetAll(dbInstance, STORE_MESSAGES);

      if (!meta) {
        meta = defaults;
        var lsContacts = lsGetJson(CONTACTS_STORAGE_KEY, null);
        if (Array.isArray(lsContacts)) {
          meta.contacts = sortContactsAlphabetically(
            stripBuiltInEmergencyContacts(lsContacts.map(sanitizeContact))
          );
        }
        meta.emergencySplitV1 = true;
        meta.interactions = lsGetJson(INTERACTIONS_STORAGE_KEY, {}) || {};
        meta.unwantedList = lsGetJson(UNWANTED_STORAGE_KEY, []) || [];
        meta.blockedList = lsGetJson(BLOCKED_LIST_STORAGE_KEY, []) || [];
        meta.blockedLogs = lsGetJson(BLOCKED_LOGS_STORAGE_KEY, []) || [];
        meta.callHistory = lsGetJson(CALL_HISTORY_STORAGE_KEY, []) || [];
        meta.settings.theme = currentTheme;
        await idbPut(dbInstance, STORE_META, meta, META_KEY);
      } else {
        var metaNeedsSave = false;
        var prevOrder = Array.isArray(meta.contacts)
          ? meta.contacts.map(function (c) { return c && c.id; }).join("|")
          : "";
        meta.contacts = Array.isArray(meta.contacts)
          ? meta.contacts.map(sanitizeContact)
          : [];
        if (!meta.emergencySplitV1) {
          meta.contacts = stripBuiltInEmergencyContacts(meta.contacts);
          meta.emergencySplitV1 = true;
          metaNeedsSave = true;
        }
        meta.contacts = sortContactsAlphabetically(meta.contacts);
        var nextOrder = meta.contacts.map(function (c) { return c && c.id; }).join("|");
        if (prevOrder !== nextOrder) {
          metaNeedsSave = true;
        }
        if (metaNeedsSave) {
          await idbPut(dbInstance, STORE_META, meta, META_KEY);
        }
        meta.senderCounts = meta.senderCounts || {};
        meta.interactions = meta.interactions || lsGetJson(INTERACTIONS_STORAGE_KEY, {}) || {};
        meta.unwantedList = Array.isArray(meta.unwantedList) ? meta.unwantedList : [];
        meta.blockedList = Array.isArray(meta.blockedList)
          ? meta.blockedList
          : (lsGetJson(BLOCKED_LIST_STORAGE_KEY, []) || []);
        meta.blockedLogs = Array.isArray(meta.blockedLogs) ? meta.blockedLogs : [];
        meta.callHistory = Array.isArray(meta.callHistory)
          ? meta.callHistory
          : (lsGetJson(CALL_HISTORY_STORAGE_KEY, []) || []);
        meta.recents = Array.isArray(meta.recents) ? meta.recents : [];
        meta.settings = Object.assign({}, defaults.settings, meta.settings || {});
        meta.settings.theme = currentTheme;
      }

      syncMetaMirrors(meta);

      var starredMap = lsGetJson(STARRED_STORAGE_KEY, {});
      messages.forEach(function (m) {
        if (typeof m.starred !== "boolean") {
          m.starred = Boolean(starredMap[m.id]);
        }
      });
      syncStarredIds(messages);

      messages.sort(function (a, b) {
        return b.createdAt - a.createdAt;
      });

      return { messages: messages, meta: meta };
    } catch (_err) {
      var fallbackMeta = cloneDefaults();
      fallbackMeta.settings.theme = currentTheme;
      if (shouldReset) {
        clearStoredDataKeys();
        memoryFallback = { messages: [], meta: fallbackMeta };
        markOneTimeResetDone();
        return { messages: [], meta: fallbackMeta };
      }
      var savedContacts = lsGetJson(CONTACTS_STORAGE_KEY, null);
      if (Array.isArray(savedContacts)) {
        fallbackMeta.contacts = sortContactsAlphabetically(
          stripBuiltInEmergencyContacts(savedContacts.map(sanitizeContact))
        );
      }
      fallbackMeta.interactions = lsGetJson(INTERACTIONS_STORAGE_KEY, {}) || {};
      fallbackMeta.unwantedList = lsGetJson(UNWANTED_STORAGE_KEY, []) || [];
      fallbackMeta.blockedList = lsGetJson(BLOCKED_LIST_STORAGE_KEY, []) || [];
      fallbackMeta.blockedLogs = lsGetJson(BLOCKED_LOGS_STORAGE_KEY, []) || [];
      fallbackMeta.callHistory = lsGetJson(CALL_HISTORY_STORAGE_KEY, []) || [];
      syncMetaMirrors(fallbackMeta);
      return {
        messages: memoryFallback.messages.slice(),
        meta: fallbackMeta
      };
    }
  }

  async function saveMeta(meta) {
    if (meta && Array.isArray(meta.contacts)) {
      meta.contacts = sortContactsAlphabetically(meta.contacts.map(sanitizeContact));
    }
    syncMetaMirrors(meta);
    memoryFallback.meta = JSON.parse(JSON.stringify(meta));
    if (!dbInstance) return;
    await idbPut(dbInstance, STORE_META, meta, META_KEY);
  }

  async function saveMessage(msg) {
    if (!dbInstance) {
      memoryFallback.messages.unshift(msg);
      return;
    }
    await idbPut(dbInstance, STORE_MESSAGES, msg);
  }

  async function deleteMessage(id) {
    if (!dbInstance) {
      memoryFallback.messages = memoryFallback.messages.filter(function (m) {
        return m.id !== id;
      });
      return;
    }
    await idbDelete(dbInstance, STORE_MESSAGES, id);
  }

  async function resetAll() {
    var currentTheme = getSavedTheme();
    var fresh = cloneDefaults();
    fresh.settings.theme = currentTheme;
    saveContactMetadata({});
    syncStarredIds([]);
    syncMetaMirrors(fresh);
    memoryFallback = { messages: [], meta: fresh };
    if (!dbInstance) {
      return { messages: [], meta: fresh };
    }
    await idbClear(dbInstance, STORE_MESSAGES);
    await idbPut(dbInstance, STORE_META, fresh, META_KEY);
    return { messages: [], meta: fresh };
  }

  global.VoicemailStorage = {
    MAX_MESSAGES_PER_USER: MAX_MESSAGES_PER_USER,
    MAX_TOTAL_MESSAGES: MAX_TOTAL_MESSAGES,
    EMERGENCY_CONTACTS: EMERGENCY_CONTACTS.map(sanitizeContact),
    normalizeCallerId: normalizeCallerId,
    getInitials: getInitials,
    getContactLetterGroup: getContactLetterGroup,
    sortContactsAlphabetically: sortContactsAlphabetically,
    sanitizeContact: sanitizeContact,
    loadContactMetadata: loadContactMetadata,
    getContactMetadataEntry: getContactMetadataEntry,
    upsertContactMetadata: upsertContactMetadata,
    removeContactMetadata: removeContactMetadata,
    getNativeContactsPlugin: getNativeContactsPlugin,
    buildNativeContactPayload: buildNativeContactPayload,
    mergeNativeContacts: mergeNativeContacts,
    getInteraction: getInteraction,
    formatActiveStatus: formatActiveStatus,
    isUnwantedCaller: isUnwantedCaller,
    isBlockedCaller: isBlockedCaller,
    detectSpamCaller: detectSpamCaller,
    getSavedTheme: getSavedTheme,
    saveTheme: saveTheme,
    getSavedLanguage: getSavedLanguage,
    saveLanguage: saveLanguage,
    syncStarredIds: syncStarredIds,
    checkQuota: checkQuota,
    initStorage: initStorage,
    saveMeta: saveMeta,
    saveMessage: saveMessage,
    deleteMessage: deleteMessage,
    resetAll: resetAll
  };
})(window);
