(function () {
  "use strict";

  var DATA = window.LISTING_GUARD_DATA;

  var state = {
    activeView: "checker",
    activeSampleId: DATA.samples[0].id,
    customImage: null,
    isRunning: false,
    hasReport: false,
    lastCheckedSignature: "",
    activeDiffTab: "diff",
    currentReport: null,
    timers: [],
    toastTimer: null
  };

  var dom = {};

  function cacheDom() {
    dom.navTabs = document.querySelectorAll("[data-view-target]");
    dom.viewChecker = document.getElementById("view-checker");
    dom.viewHow = document.getElementById("view-how-it-works");

    dom.sampleTabs = document.getElementById("sample-tabs");
    dom.btnResetSample = document.getElementById("btn-reset-sample");
    dom.inputCategory = document.getElementById("input-category");
    dom.displaySku = document.getElementById("display-sku");
    dom.displayPrice = document.getElementById("display-price");

    dom.dropzoneArea = document.getElementById("dropzone-area");
    dom.imagePreview = document.getElementById("product-image-preview");
    dom.imageSourceTag = document.getElementById("image-source-tag");
    dom.imageCaptionText = document.getElementById("image-caption-text");
    dom.visualSummaryChips = document.getElementById("visual-summary-chips");
    dom.inputImageFile = document.getElementById("input-image-file");
    dom.btnRestoreSampleImg = document.getElementById("btn-restore-sample-img");

    dom.inputTitle = document.getElementById("input-title");
    dom.titleCharCount = document.getElementById("title-char-count");
    dom.inputDescription = document.getElementById("input-description");
    dom.descCharCount = document.getElementById("desc-char-count");
    dom.testPhraseChips = document.querySelectorAll("[data-insert-phrase]");

    dom.dirtyIndicator = document.getElementById("dirty-indicator");
    dom.btnRunCheck = document.getElementById("btn-run-check");
    dom.btnRunCheckLabel = document.getElementById("btn-run-check-label");
    dom.btnIdleStart = document.getElementById("btn-idle-start");

    dom.panelIdle = document.getElementById("panel-idle");
    dom.panelLoading = document.getElementById("panel-loading");
    dom.loadingTitle = document.getElementById("loading-title");
    dom.loadingSubtitle = document.getElementById("loading-subtitle");
    dom.loadingStepCounter = document.getElementById("loading-step-counter");
    dom.pipelineProgressBar = document.getElementById("pipeline-progress-bar");
    dom.pipelineStepsList = document.getElementById("pipeline-steps-list");

    dom.panelReport = document.getElementById("panel-report");
    dom.scoreRingBox = document.getElementById("score-ring-box");
    dom.scoreNumber = document.getElementById("score-number");
    dom.statusPill = document.getElementById("status-pill");
    dom.scoreHeadlineMsg = document.getElementById("score-headline-msg");
    dom.scoreMeterFill = document.getElementById("score-meter-fill");

    dom.counterCardMismatch = document.getElementById("counter-card-mismatch");
    dom.counterCardPolicy = document.getElementById("counter-card-policy");
    dom.counterCardMissing = document.getElementById("counter-card-missing");
    dom.countMismatch = document.getElementById("count-mismatch");
    dom.countPolicy = document.getElementById("count-policy");
    dom.countMissing = document.getElementById("count-missing");

    dom.issuesTotalBadge = document.getElementById("issues-total-badge");
    dom.issuesListContainer = document.getElementById("issues-list-container");

    dom.diffTabs = document.querySelectorAll("[data-diff-tab]");
    dom.diffPaneDiff = document.getElementById("diff-pane-diff");
    dom.diffPaneClean = document.getElementById("diff-pane-clean");
    dom.diffTitleBox = document.getElementById("diff-title-box");
    dom.diffTitleContent = document.getElementById("diff-title-content");
    dom.diffDescriptionContent = document.getElementById("diff-description-content");
    dom.cleanDescriptionContent = document.getElementById("clean-description-content");
    dom.btnCopyClean = document.getElementById("btn-copy-clean");

    dom.rewriteActionBar = document.getElementById("rewrite-action-bar");
    dom.rewriteFooterHint = document.getElementById("rewrite-footer-hint");
    dom.btnQuickFillPlaceholders = document.getElementById("btn-quick-fill-placeholders");
    dom.btnApplyAndRecheck = document.getElementById("btn-apply-and-recheck");
    dom.btnApplyLabel = document.getElementById("btn-apply-label");

    dom.btnToggleBackstage = document.getElementById("btn-toggle-backstage");
    dom.backstageSummaryTag = document.getElementById("backstage-summary-tag");
    dom.backstageToggleText = document.getElementById("backstage-toggle-text");
    dom.backstageDrawerBody = document.getElementById("backstage-drawer-body");
    dom.comparisonTableBody = document.getElementById("comparison-table-body");
    dom.retrievedPoliciesList = document.getElementById("retrieved-policies-list");

    dom.jumpSampleBtns = document.querySelectorAll("[data-jump-sample]");
    dom.toastBox = document.getElementById("toast-notification");
    dom.toastMessage = document.getElementById("toast-message");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clearAllTimers() {
    while (state.timers.length > 0) {
      clearTimeout(state.timers.pop());
    }
  }

  function showToast(message) {
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    dom.toastMessage.textContent = message;
    dom.toastBox.classList.add("is-visible");
    state.toastTimer = setTimeout(function () {
      dom.toastBox.classList.remove("is-visible");
    }, 2400);
  }

  function getActiveSample() {
    for (var i = 0; i < DATA.samples.length; i++) {
      if (DATA.samples[i].id === state.activeSampleId) {
        return DATA.samples[i];
      }
    }
    return DATA.samples[0];
  }

  function getCurrentSignature() {
    var imgKey = state.customImage ? "custom:" + state.customImage.fileName : "sample:" + state.activeSampleId;
    return [
      dom.inputCategory.value,
      imgKey,
      dom.inputTitle.value.trim(),
      dom.inputDescription.value.trim()
    ].join("||");
  }

  function updateCountersAndDirtyState() {
    var titleLen = dom.inputTitle.value.length;
    var descLen = dom.inputDescription.value.length;
    dom.titleCharCount.textContent = titleLen + "/120 ký tự";
    dom.descCharCount.textContent = descLen + " ký tự";

    if (state.hasReport && !state.isRunning) {
      var isDirty = getCurrentSignature() !== state.lastCheckedSignature;
      dom.dirtyIndicator.classList.toggle("is-hidden", !isDirty);
    } else {
      dom.dirtyIndicator.classList.add("is-hidden");
    }
  }

  function getEffectiveVisualAttributes() {
    if (state.customImage) {
      return state.customImage.visualAttributes;
    }
    return getActiveSample().visualAttributes;
  }

  function buildCustomVisualAttributes(fileName) {
    var lower = String(fileName || "").toLowerCase();
    var colorAttr = null;

    if (/(trang|white)/.test(lower)) {
      colorAttr = {
        label: "Màu sắc trên ảnh tải lên",
        value: "Trắng",
        expectedKeywords: ["trắng", "white"],
        replacementColorText: "màu trắng"
      };
    } else if (/(den|black)/.test(lower)) {
      colorAttr = {
        label: "Màu sắc trên ảnh tải lên",
        value: "Đen",
        expectedKeywords: ["đen", "black"],
        replacementColorText: "màu đen"
      };
    } else if (/(hong|pink)/.test(lower)) {
      colorAttr = {
        label: "Màu sắc trên ảnh tải lên",
        value: "Hồng",
        expectedKeywords: ["hồng", "pink"],
        replacementColorText: "màu hồng"
      };
    } else if (/(reu|xanh-la|green)/.test(lower)) {
      colorAttr = {
        label: "Màu sắc trên ảnh tải lên",
        value: "Xanh rêu / Xanh lá",
        expectedKeywords: ["xanh rêu", "xanh lá", "rêu"],
        replacementColorText: "màu xanh rêu"
      };
    }

    var capMatch = lower.match(/(\d{2,4})\s*ml/);
    var capAttr = null;
    if (capMatch) {
      var mlVal = parseInt(capMatch[1], 10);
      capAttr = {
        label: "Dung tích trên ảnh tải lên",
        value: mlVal + "ml",
        expectedMl: mlVal
      };
    }

    return {
      isCustomUpload: true,
      fileName: fileName,
      productType: {
        label: "Nguồn hình ảnh",
        value: "Ảnh tải từ máy (" + fileName + ")"
      },
      color: colorAttr,
      capacity: capAttr,
      material: null,
      labelClaim: null
    };
  }

  function renderSampleTabs() {
    var html = "";
    for (var i = 0; i < DATA.samples.length; i++) {
      var s = DATA.samples[i];
      var activeCls = s.id === state.activeSampleId ? " is-active" : "";
      html +=
        '<button type="button" role="tab" class="sample-pill' +
        activeCls +
        '" aria-selected="' +
        (s.id === state.activeSampleId ? "true" : "false") +
        '" data-sample-id="' +
        escapeHtml(s.id) +
        '">' +
        '<span class="sample-pill-top">' +
        escapeHtml(s.tabLabel) +
        "</span>" +
        '<span class="sample-pill-sub">' +
        escapeHtml(s.tabSub) +
        "</span>" +
        "</button>";
    }
    dom.sampleTabs.innerHTML = html;

    var pills = dom.sampleTabs.querySelectorAll("[data-sample-id]");
    for (var j = 0; j < pills.length; j++) {
      pills[j].addEventListener("click", function () {
        var targetId = this.getAttribute("data-sample-id");
        if (targetId) {
          loadSample(targetId);
        }
      });
    }
  }

  function renderVisualSummaryChips() {
    var vis = getEffectiveVisualAttributes();
    var chips = [];

    if (vis.productType) {
      chips.push(vis.productType.value);
    }
    if (vis.color) {
      chips.push("Màu: " + vis.color.value);
    }
    if (vis.capacity) {
      chips.push("Bao bì: " + vis.capacity.value);
    }
    if (vis.material) {
      chips.push("Nhãn: " + vis.material.value);
    }
    if (vis.labelClaim) {
      chips.push("Công dụng nhãn: " + vis.labelClaim.value);
    }
    if (vis.isCustomUpload && !vis.color && !vis.capacity) {
      chips.push("Rà soát quy định sàn & thông tin bắt buộc theo ngành hàng");
    }

    var html = "";
    for (var i = 0; i < chips.length; i++) {
      html += '<span class="visual-chip">' + escapeHtml(chips[i]) + "</span>";
    }
    dom.visualSummaryChips.innerHTML = html;
  }

  function loadSample(sampleId) {
    clearAllTimers();
    state.isRunning = false;
    state.activeSampleId = sampleId;
    state.customImage = null;
    state.hasReport = false;
    state.currentReport = null;
    state.lastCheckedSignature = "";

    var sample = getActiveSample();
    renderSampleTabs();

    dom.inputCategory.value = sample.category;
    dom.displaySku.textContent = sample.sku;
    dom.displayPrice.textContent = sample.price;

    dom.imagePreview.src = sample.imageSrc;
    dom.imagePreview.alt = sample.imageCaption;
    dom.imageSourceTag.textContent = "Ảnh mẫu đối chiếu";
    dom.imageCaptionText.textContent = sample.imageCaption;
    dom.btnRestoreSampleImg.classList.add("is-hidden");
    dom.inputImageFile.value = "";

    dom.inputTitle.value = sample.title;
    dom.inputDescription.value = sample.description;

    renderVisualSummaryChips();
    updateCountersAndDirtyState();

    dom.btnRunCheck.disabled = false;
    dom.btnRunCheckLabel.textContent = "Kiểm tra tin đăng";
    dom.panelLoading.classList.add("is-hidden");
    dom.panelReport.classList.add("is-hidden");
    dom.panelIdle.classList.remove("is-hidden");

    setBackstageExpanded(false);
  }

  function addSpanEdit(editsList, text, regex, replacementFn, meta) {
    regex.lastIndex = 0;
    var match;
    var foundMatches = [];
    while ((match = regex.exec(text)) !== null) {
      var start = match.index;
      var orig = match[0];
      var end = start + orig.length;
      if (orig.length === 0) {
        regex.lastIndex++;
        continue;
      }
      var rep = typeof replacementFn === "function" ? replacementFn(match) : replacementFn;
      foundMatches.push({
        start: start,
        end: end,
        original: orig,
        replacement: rep,
        meta: meta || {}
      });
      if (!regex.global) {
        break;
      }
    }
    for (var i = 0; i < foundMatches.length; i++) {
      editsList.push(foundMatches[i]);
    }
    return foundMatches;
  }

  function resolveNonOverlappingEdits(edits) {
    var sorted = edits.slice().sort(function (a, b) {
      var lenDiff = (b.end - b.start) - (a.end - a.start);
      return lenDiff !== 0 ? lenDiff : a.start - b.start;
    });

    var accepted = [];
    for (var i = 0; i < sorted.length; i++) {
      var cand = sorted[i];
      var overlaps = false;
      for (var j = 0; j < accepted.length; j++) {
        var ex = accepted[j];
        if (cand.start < ex.end && cand.end > ex.start) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        accepted.push(cand);
      }
    }

    accepted.sort(function (a, b) {
      return a.start - b.start;
    });
    return accepted;
  }

  function highlightPlaceholdersInEscapedHtml(escapedHtml) {
    return escapedHtml.replace(/\[Bổ sung[^\]]*\]/g, function (m) {
      return '<mark class="diff-placeholder">' + m + "</mark>";
    });
  }

  function buildRewrittenOutputs(originalText, rawEdits, appendedPlaceholderLines) {
    var cleanEdits = resolveNonOverlappingEdits(rawEdits);
    var cursor = 0;
    var diffHtml = "";
    var cleanText = "";

    for (var i = 0; i < cleanEdits.length; i++) {
      var ed = cleanEdits[i];
      var untouched = originalText.slice(cursor, ed.start);
      diffHtml += highlightPlaceholdersInEscapedHtml(escapeHtml(untouched));
      cleanText += untouched;

      diffHtml += '<del class="diff-del">' + escapeHtml(ed.original) + "</del>";
      if (ed.replacement && ed.replacement.trim().length > 0) {
        var rep = ed.replacement;
        if (/(^|[\n.!?]\s*|(^|\n)\s*-\s*)$/.test(originalText.slice(0, ed.start))) {
          rep = rep.charAt(0).toUpperCase() + rep.slice(1);
        }
        diffHtml += '<ins class="diff-ins">' + highlightPlaceholdersInEscapedHtml(escapeHtml(rep)) + "</ins>";
        cleanText += rep;
      }

      cursor = ed.end;
    }

    var tail = originalText.slice(cursor);
    diffHtml += highlightPlaceholdersInEscapedHtml(escapeHtml(tail));
    cleanText += tail;

    if (appendedPlaceholderLines && appendedPlaceholderLines.length > 0) {
      var prefixNewline = cleanText.length > 0 && !/\n$/.test(cleanText) ? "\n" : "";
      cleanText += prefixNewline;
      diffHtml += prefixNewline;

      for (var k = 0; k < appendedPlaceholderLines.length; k++) {
        var lineObj = appendedPlaceholderLines[k];
        var nl = k > 0 ? "\n" : "";
        var fullLine = "- " + lineObj.prefix + ": " + lineObj.placeholder;
        cleanText += nl + fullLine;
        diffHtml +=
          nl +
          '<ins class="diff-ins">- ' +
          escapeHtml(lineObj.prefix) +
          ": </ins>" +
          '<mark class="diff-placeholder">' +
          escapeHtml(lineObj.placeholder) +
          "</mark>";
      }
    }

    return {
      diffHtml: diffHtml,
      cleanText: cleanText,
      appliedCount: cleanEdits.length + (appendedPlaceholderLines ? appendedPlaceholderLines.length : 0)
    };
  }

  function analyzeListing(input) {
    var category = input.category;
    var title = input.title;
    var desc = input.description;
    var combined = title + "\n" + desc;
    var lowerCombined = combined.toLowerCase();
    var vis = input.visual;

    var issues = [];
    var titleEdits = [];
    var descEdits = [];
    var appendedLines = [];
    var comparisonRows = [];
    var triggeredPoliciesMap = {};

    function markPolicyTriggered(code, statusType) {
      if (!code) return;
      if (statusType === "conflict" || !triggeredPoliciesMap[code]) {
        triggeredPoliciesMap[code] = statusType;
      }
    }

    if (vis.productType) {
      comparisonRows.push({
        field: vis.productType.label,
        imageVal: vis.productType.value,
        textVal: title.length > 4 ? title : "Đã nêu trong bài viết",
        status: "match",
        statusText: "Khớp"
      });
    }

    if (vis.color) {
      var colorConflictsFound = [];
      var colorMentionRegex =
        /(?:tông\s+áo\s+|phiên\s+bản\s+|áo\s+|bình\s+|vỏ\s+)?màu\s+(trắng(?:\s+tinh\s+khôi)?|đen(?:\s+tuyền)?|hồng(?:\s+pastel)?(?:\s+cực\s+xinh)?|xanh\s+rêu(?:\s+đậm)?|xanh\s+dương|xanh\s+lá|đỏ(?:\s+đô)?|vàng(?:\s+kem)?|tím(?:\s+khoai\s+môn)?|cam|nâu(?:\s+đất)?|be|xám)(?:\s+trẻ\s+trung|\s+cực\s+xinh)?/gi;

      var hasExpectedColor = false;
      for (var ci = 0; ci < vis.color.expectedKeywords.length; ci++) {
        if (lowerCombined.indexOf(vis.color.expectedKeywords[ci]) !== -1) {
          hasExpectedColor = true;
          break;
        }
      }

      function scanColorInField(fieldText, targetEditsArr) {
        colorMentionRegex.lastIndex = 0;
        var m;
        while ((m = colorMentionRegex.exec(fieldText)) !== null) {
          var fullPhrase = m[0];
          var detectedHue = m[1].toLowerCase();
          var matchesExpected = false;
          for (var ek = 0; ek < vis.color.expectedKeywords.length; ek++) {
            if (detectedHue.indexOf(vis.color.expectedKeywords[ek]) !== -1) {
              matchesExpected = true;
              break;
            }
          }
          if (!matchesExpected) {
            colorConflictsFound.push(fullPhrase);
            var prefixWord = "";
            if (/^tông\s+áo/i.test(fullPhrase)) {
              prefixWord = "Tông áo ";
            } else if (/^phiên\s+bản/i.test(fullPhrase)) {
              prefixWord = "Phiên bản ";
            } else if (/^áo\s+/i.test(fullPhrase)) {
              prefixWord = "áo ";
            } else if (/^bình\s+/i.test(fullPhrase)) {
              prefixWord = "bình ";
            }
            targetEditsArr.push({
              start: m.index,
              end: m.index + fullPhrase.length,
              original: fullPhrase,
              replacement: prefixWord + vis.color.replacementColorText
            });
          }
        }
      }

      scanColorInField(title, titleEdits);
      scanColorInField(desc, descEdits);

      if (colorConflictsFound.length > 0) {
        var wrongColorSample = colorConflictsFound[0];
        issues.push({
          bucket: "mismatch",
          severity: "critical",
          severityLabel: "Nghiêm trọng",
          typeLabel: "Sai lệch màu sắc giữa ảnh và mô tả",
          explanation:
            "Ảnh đại diện của sản phẩm là " +
            vis.color.value.toLowerCase() +
            ', nhưng nội dung đang ghi "' +
            wrongColorSample +
            '". Khách đặt mua nhìn ảnh nhận hàng khác màu hoặc đọc chữ tưởng mẫu khác đều rất dễ bấm trả hàng hoàn tiền vì lý do giao sai mẫu.',
          quote: wrongColorSample,
          policyCode: "ĐB-01"
        });
        markPolicyTriggered("ĐB-01", "conflict");

        comparisonRows.push({
          field: "Màu sắc sản phẩm",
          imageVal: vis.color.value,
          textVal: wrongColorSample,
          status: "conflict",
          statusText: "Mâu thuẫn"
        });
      } else if (hasExpectedColor) {
        markPolicyTriggered("ĐB-01", "pass");
        comparisonRows.push({
          field: "Màu sắc sản phẩm",
          imageVal: vis.color.value,
          textVal: "Đúng màu " + vis.color.value.toLowerCase(),
          status: "match",
          statusText: "Khớp"
        });
      } else {
        comparisonRows.push({
          field: "Màu sắc sản phẩm",
          imageVal: vis.color.value,
          textVal: "Chưa ghi rõ màu trong mô tả",
          status: "missing",
          statusText: "Thiếu"
        });
      }
    }

    if (vis.capacity && vis.capacity.expectedMl) {
      var expectedMl = vis.capacity.expectedMl;
      var volConflicts = [];
      var hasMatchingVol = false;
      var volRegex = /(?:dung\s+tích(?:\s+lớn|\s+nhỏ|\s+tiêu\s+chuẩn)?\s*)?(\d+(?:[.,]\d+)?)\s*(ml|lít|lit)\b/gi;

      function scanVolumeInField(fieldText, targetEditsArr) {
        volRegex.lastIndex = 0;
        var vm;
        while ((vm = volRegex.exec(fieldText)) !== null) {
          var rawPhrase = vm[0];
          var numVal = parseFloat(vm[1].replace(",", "."));
          var unit = vm[2].toLowerCase();
          var inMl = unit === "ml" ? Math.round(numVal) : Math.round(numVal * 1000);

          if (inMl === expectedMl) {
            hasMatchingVol = true;
          } else {
            volConflicts.push(rawPhrase);
            var hasPrefix = /dung\s+tích/i.test(rawPhrase);
            var cleanVolText = hasPrefix ? "Dung tích tiêu chuẩn " + expectedMl + "ml" : expectedMl + "ml";
            targetEditsArr.push({
              start: vm.index,
              end: vm.index + rawPhrase.length,
              original: rawPhrase,
              replacement: cleanVolText
            });
          }
        }
      }

      scanVolumeInField(title, titleEdits);
      scanVolumeInField(desc, descEdits);

      if (volConflicts.length > 0) {
        issues.push({
          bucket: "mismatch",
          severity: "critical",
          severityLabel: "Nghiêm trọng",
          typeLabel: "Sai lệch dung tích so với chữ in trên sản phẩm",
          explanation:
            "Trên bao bì/thân sản phẩm trong ảnh in rõ dung tích " +
            vis.capacity.value +
            ', nhưng bài mô tả đang ghi "' +
            volConflicts[0] +
            '". Kê khai chênh lệch định lượng thực tế sẽ bị từ chối duyệt bài và khiến người mua khiếu nại thiếu dung tích.',
          quote: volConflicts[0],
          policyCode: "ĐB-02"
        });
        markPolicyTriggered("ĐB-02", "conflict");

        comparisonRows.push({
          field: "Dung tích định lượng",
          imageVal: vis.capacity.value + " (in trên sản phẩm)",
          textVal: volConflicts[0],
          status: "conflict",
          statusText: "Mâu thuẫn"
        });
      } else if (hasMatchingVol) {
        markPolicyTriggered("ĐB-02", "pass");
        comparisonRows.push({
          field: "Dung tích định lượng",
          imageVal: vis.capacity.value,
          textVal: expectedMl + "ml",
          status: "match",
          statusText: "Khớp"
        });
      } else {
        comparisonRows.push({
          field: "Dung tích định lượng",
          imageVal: vis.capacity.value,
          textVal: "Chưa ghi dung tích",
          status: "missing",
          statusText: "Thiếu"
        });
      }
    }

    if (vis.labelClaim) {
      var labelConflictRegex =
        /(?:đặc\s+trị(?:\s+dứt\s+điểm)?\s+|trị(?:\s+dứt\s+điểm|\s+sạch)?\s+|xóa\s+mờ\s+vĩnh\s+viễn\s+)?(nám(?:\s+tàn\s+nhang)?|tàn\s+nhang|mụn\s+bọc|sẹo\s+rỗ)(?:\s+sau\s+\d+\s*(?:ngày|tuần)(?:\s+sử\s+dụng)?)?/gi;

      var claimConflictMatches = addSpanEdit(
        descEdits,
        desc,
        labelConflictRegex,
        "hỗ trợ cấp ẩm sâu và phục hồi làn da khô ráp với Panthenol 5% kết hợp HA"
      );
      var titleClaimConflicts = addSpanEdit(
        titleEdits,
        title,
        labelConflictRegex,
        "cấp ẩm phục hồi da"
      );
      var allClaimConflicts = titleClaimConflicts.concat(claimConflictMatches);

      if (allClaimConflicts.length > 0) {
        issues.push({
          bucket: "mismatch",
          severity: "critical",
          severityLabel: "Nghiêm trọng",
          typeLabel: "Sai lệch bản chất công dụng so với nhãn chai",
          explanation:
            'Nhãn chai trong ảnh ghi rõ dòng công dụng "Dưỡng ẩm phục hồi (Panthenol 5% + HA)", không phải sản phẩm xử lý sắc tố nám hay tàn nhang. Ghi lệch công dụng nhãn gốc khiến khách dùng không thấy hết nám sẽ khiếu nại hàng giả/sai mô tả.',
          quote: allClaimConflicts[0].original,
          policyCode: "ĐB-02"
        });
        markPolicyTriggered("ĐB-02", "conflict");

        comparisonRows.push({
          field: "Công dụng trên nhãn",
          imageVal: vis.labelClaim.value,
          textVal: allClaimConflicts[0].original,
          status: "conflict",
          statusText: "Mâu thuẫn"
        });
      } else {
        markPolicyTriggered("ĐB-02", "pass");
        comparisonRows.push({
          field: "Công dụng trên nhãn",
          imageVal: vis.labelClaim.value,
          textVal: "Cấp ẩm, phục hồi da",
          status: "match",
          statusText: "Khớp"
        });
      }
    }

    if (vis.material) {
      var hasMat = false;
      for (var mi = 0; mi < vis.material.expectedKeywords.length; mi++) {
        if (lowerCombined.indexOf(vis.material.expectedKeywords[mi]) !== -1) {
          hasMat = true;
          break;
        }
      }
      comparisonRows.push({
        field: "Chất liệu sản phẩm",
        imageVal: vis.material.value,
        textVal: hasMat ? vis.material.value : "Chưa nêu rõ chất liệu",
        status: hasMat ? "match" : "missing",
        statusText: hasMat ? "Khớp" : "Thiếu"
      });
      if (hasMat) {
        markPolicyTriggered("ĐB-12", "pass");
      }
    }

    var offPlatformRegex =
      /(?:khách\s+sỉ\s+lẻ\s+)?(?:liên\s+hệ\s+|nhắn\s+|ib\s+|inbox\s+|kết\s+bạn\s+)?(?:zalo|facebook|fb\.com|sđt|hotline)(?:[^.\n]|\.(?=\d))*|(?:liên\s+hệ|gọi|nhắn|inbox)\s*(?:số\s*)?(?:03|05|07|08|09)\d[\d.\-\s]{7,11}(?:[^.\n]|\.(?=\d))*|\b(?:03|05|07|08|09)\d{2}[.\-\s]?\d{3}[.\-\s]?\d{3}\b/gi;

    var offTitle = addSpanEdit(
      titleEdits,
      title,
      offPlatformRegex,
      "nhắn qua mục Chat của gian hàng"
    );
    var offDesc = addSpanEdit(
      descEdits,
      desc,
      offPlatformRegex,
      "khách mua số lượng nhiều vui lòng nhắn qua mục Chat của gian hàng trên sàn để nhận ưu đãi combo"
    );
    var allOffPlatform = offTitle.concat(offDesc);

    if (allOffPlatform.length > 0) {
      issues.push({
        bucket: "policy",
        severity: "critical",
        severityLabel: "Nghiêm trọng",
        typeLabel: "Điều hướng khách giao dịch ngoài sàn",
        explanation:
          "Bài viết đang chèn thông tin liên hệ riêng (Zalo / số điện thoại / kênh ngoài sàn). Đây là vi phạm nghiêm trọng nhất trên sàn TMĐT: tin đăng sẽ bị khóa ngay lập tức và gian hàng có nguy cơ bị trừ điểm hiển thị.",
        quote: allOffPlatform[0].original.trim(),
        policyCode: "ĐB-03"
      });
      markPolicyTriggered("ĐB-03", "conflict");
    }

    var medicalClaimRegex =
      /(?:công\s+thức\s+chuyên\s+sâu\s+)?(?:(?:cam\s+kết|đảm\s+bảo)\s+)?(?:100%\s+)?(?:đặc\s+trị(?:\s+dứt\s+điểm)?|trị\s+dứt\s+điểm|trị\s+tận\s+gốc|chữa\s+khỏi(?:\s+hoàn\s+toàn)?|xóa\s+sạch\s+vĩnh\s+viễn)[^.,\n]*(?:sau\s+\d+\s*(?:ngày|tuần|giờ)(?:\s+sử\s+dụng)?)?/gi;

    var medTitle = addSpanEdit(titleEdits, title, medicalClaimRegex, "hỗ trợ chăm sóc và cải thiện");
    var medDesc = addSpanEdit(
      descEdits,
      desc,
      medicalClaimRegex,
      function (m) {
        if (/nám|tàn\s+nhang/i.test(m[0])) {
          return "Công thức hỗ trợ cấp ẩm sâu và phục hồi làn da khô ráp với Panthenol 5% kết hợp HA";
        }
        return "hỗ trợ cải thiện dần khi sử dụng đều đặn theo hướng dẫn";
      }
    );
    var allMedical = medTitle.concat(medDesc);

    if (allMedical.length > 0) {
      issues.push({
        bucket: "policy",
        severity: "critical",
        severityLabel: "Nghiêm trọng",
        typeLabel: "Quảng cáo công dụng điều trị như thuốc",
        explanation:
          'Các cụm từ như "đặc trị", "trị dứt điểm", "chữa khỏi" hoặc cam kết khỏi hẳn sau vài ngày chỉ áp dụng cho thuốc điều trị có số đăng ký y tế. Dùng cho hàng tiêu dùng/mỹ phẩm sẽ bị chặn duyệt bài.',
        quote: allMedical[0].original.trim(),
        policyCode: "ĐB-04"
      });
      markPolicyTriggered("ĐB-04", "conflict");
    }

    var slimmingRegex =
      /(?:mặc\s+vào\s+gọn\s+dáng\s+)?(?:hỗ\s+trợ\s+)?(?:giảm\s+mỡ(?:\s+bụng)?(?:\s+tức\s+thì)?|giảm\s+cân(?:\s+tan\s+mỡ)?(?:\s+tức\s+thì|\s+cấp\s+tốc)?|tan\s+mỡ(?:\s+tức\s+thì)?|đốt\s+mỡ\s+thừa)[^.,\n]*/gi;

    var slimTitle = addSpanEdit(titleEdits, title, slimmingRegex, "tôn dáng gọn gàng");
    var slimDesc = addSpanEdit(
      descEdits,
      desc,
      slimmingRegex,
      function (m) {
        if (category === "fashion") {
          return /^mặc\s+vào/i.test(m[0])
            ? "với phom suông rộng giúp che khuyết điểm vòng bụng, mặc vào trông gọn gàng tự nhiên"
            : "phom suông rộng giúp che khuyết điểm vòng bụng, mặc vào trông gọn gàng tự nhiên";
        }
        return "thiết kế gọn gàng, hỗ trợ sử dụng tiện lợi hằng ngày";
      }
    );
    var allSlimming = slimTitle.concat(slimDesc);

    if (allSlimming.length > 0) {
      issues.push({
        bucket: "policy",
        severity: "critical",
        severityLabel: "Nghiêm trọng",
        typeLabel: "Phóng đại hiệu quả giảm cân / giảm mỡ tức thì",
        explanation:
          "Sản phẩm không được cam kết làm giảm mỡ hay giảm cân tức thì. Chỉ nên mô tả phom dáng giúp che khuyết điểm tự nhiên để tránh bị hệ thống kiểm duyệt đánh dấu quảng cáo sai sự thật.",
        quote: allSlimming[0].original.trim(),
        policyCode: "ĐB-05"
      });
      markPolicyTriggered("ĐB-05", "conflict");
    }

    var extremeInsulationRegex =
      /(?:khả\s+năng\s+)?giữ\s+(?:nóng|lạnh|nhiệt)\s+(?:lên\s+đến\s+)?(?:48|60|72|96)\s*(?:tiếng|giờ|h)(?:\s+số\s*1\s+thị\s+trường)?/gi;

    var insulTitle = addSpanEdit(titleEdits, title, extremeInsulationRegex, "giữ nhiệt ổn định 6-12 tiếng");
    var insulDesc = addSpanEdit(
      descEdits,
      desc,
      extremeInsulationRegex,
      "Lõi inox 304 hai lớp hút chân không hỗ trợ giữ nóng khoảng 6-8 tiếng, giữ lạnh 10-12 tiếng"
    );
    var allInsul = insulTitle.concat(insulDesc);

    var superlativeRegex =
      /(?:chất\s+lượng\s+)?số\s*1(?:\s+thị\s+trường|\s+việt\s+nam|\s+hiện\s+nay)?|(?:tốt|rẻ|bền|đẹp)\s+nhất\s+(?:thị\s+trường|việt\s+nam|hiện\s+nay)|(?:(?:cam\s+kết|đảm\s+bảo)\s+)?(?:hiệu\s+quả\s+|an\s+toàn\s+|chuẩn\s+)?100%(?!\s*(?:cotton|sợi|polyester|linen|lụa|inox)\b)(?:\s+không\s+kích\s+ứng(?:\s+kể\s+cả\s+da\s+nhạy\s+cảm\s+nhất)?)?/gi;

    var supTitle = addSpanEdit(titleEdits, title, superlativeRegex, "chất lượng ổn định");
    var supDesc = addSpanEdit(descEdits, desc, superlativeRegex, function (m) {
      if (/kích\s+ứng/i.test(m[0])) {
        return "phù hợp cho da khô và da nhạy cảm; nên thử trước trên vùng da nhỏ ở cổ tay khi mới bắt đầu dùng";
      }
      return "chất lượng ổn định, đáp ứng tốt nhu cầu sử dụng thực tế";
    });
    var allSup = supTitle.concat(supDesc);

    var authClaimRegex = /(?:hàng|bao|chuẩn|cam\s+kết)\s+auth(?:\s+chuẩn\s+công\s+ty|\s+xách\s+tay)?/gi;
    var authTitle = addSpanEdit(titleEdits, title, authClaimRegex, "sản phẩm nguyên tem nhãn");
    var authDesc = addSpanEdit(descEdits, desc, authClaimRegex, "Sản phẩm nguyên tem niêm phong nhà sản xuất");
    var allAuth = authTitle.concat(authDesc);

    if (allInsul.length > 0) {
      issues.push({
        bucket: "policy",
        severity: "critical",
        severityLabel: "Nghiêm trọng",
        typeLabel: "Kê khai quá mức thời gian giữ nhiệt & tự phong 'số 1'",
        explanation:
          'Cụm "' +
          allInsul[0].original.trim() +
          '" vừa vướng từ khóa so sánh nhất không có kiểm chứng, vừa kê khai thời gian giữ nóng vượt xa thực tế bình cá nhân 500ml (thông thường 6-12 tiếng), rất dễ nhận đánh giá 1 sao từ khách mua.',
        quote: allInsul[0].original.trim(),
        policyCode: "ĐB-06"
      });
      markPolicyTriggered("ĐB-06", "conflict");
      markPolicyTriggered("ĐB-11", "conflict");
    }

    var standaloneSupQuotes = [];
    for (var si = 0; si < allSup.length; si++) {
      var sText = allSup[si].original.trim();
      var coveredByInsul = false;
      for (var ii = 0; ii < allInsul.length; ii++) {
        if (allInsul[ii].original.indexOf(sText) !== -1) {
          coveredByInsul = true;
          break;
        }
      }
      if (!coveredByInsul) {
        standaloneSupQuotes.push(sText);
      }
    }

    if (standaloneSupQuotes.length > 0 || allAuth.length > 0) {
      var combinedQuotes = standaloneSupQuotes.slice();
      if (allAuth.length > 0) {
        combinedQuotes.push(allAuth[0].original.trim());
      }

      var explainParts = [];
      if (standaloneSupQuotes.length > 0) {
        explainParts.push(
          'Cụm "' +
            standaloneSupQuotes[0] +
            '" sử dụng từ ngữ khẳng định tuyệt đối / so sánh nhất chưa có chứng nhận kiểm định nên dễ bị từ chối duyệt.'
        );
        markPolicyTriggered("ĐB-06", "conflict");
      }
      if (allAuth.length > 0) {
        explainParts.push(
          'Từ "' +
            allAuth[0].original.trim() +
            '" chỉ được dùng khi shop đã nộp hóa đơn VAT hoặc giấy ủy quyền thương hiệu trên cổng hồ sơ.'
        );
        markPolicyTriggered("ĐB-07", "conflict");
      }

      issues.push({
        bucket: "policy",
        severity: "critical",
        severityLabel: "Nghiêm trọng",
        typeLabel:
          standaloneSupQuotes.length > 0 && allAuth.length > 0
            ? "Khẳng định tuyệt đối & tuyên bố 'Hàng Auth' chưa đính kèm hồ sơ"
            : standaloneSupQuotes.length > 0
            ? "Sử dụng từ ngữ khẳng định tuyệt đối / so sánh nhất"
            : "Tuyên bố 'Hàng Auth' khi chưa đính kèm hồ sơ thương hiệu",
        explanation: explainParts.join(" "),
        quote: combinedQuotes.join(" · "),
        policyCode: standaloneSupQuotes.length > 0 ? "ĐB-06" : "ĐB-07"
      });
    }

    var placeholderMatches = combined.match(/\[Bổ sung[^\]]*\]/g) || [];
    var hasUnfilledPlaceholders = placeholderMatches.length > 0;

    if (category === "fashion") {
      var hasSizePlaceholder = /\[Bổ sung[^\]]*size[^\]]*\]/i.test(combined);
      var hasRealSizeInfo =
        !hasSizePlaceholder &&
        /(bảng\s*size|size\s*[smlx]{1,3}\b|\d{2}\s*-\s*\d{2}\s*kg|chiều\s*cao.*cân\s*nặng)/i.test(combined);

      if (hasRealSizeInfo) {
        markPolicyTriggered("ĐB-08", "pass");
        comparisonRows.push({
          field: "Bảng kích cỡ (Size)",
          imageVal: "Không thể hiện trên mặt áo",
          textVal: "Đã có thông số kích cỡ chi tiết",
          status: "match",
          statusText: "Khớp"
        });
      } else if (hasSizePlaceholder) {
        markPolicyTriggered("ĐB-08", "missing");
        comparisonRows.push({
          field: "Bảng kích cỡ (Size)",
          imageVal: "Không thể hiện trên mặt áo",
          textVal: "Đang chờ điền số đo thật vào mục [Bổ sung ...]",
          status: "missing",
          statusText: "Thiếu"
        });
      } else {
        issues.push({
          bucket: "missing",
          severity: "warning",
          severityLabel: "Cần bổ sung",
          typeLabel: "Thiếu bảng kích cỡ tham khảo (Ngành Thời trang)",
          explanation:
            "Bài mô tả chưa có bảng size (S/M/L/XL kèm chiều cao, cân nặng tham khảo). Với quần áo form rộng, khách tự đoán size rất dễ mặc quá rộng hoặc chật rồi gửi yêu cầu đổi trả.",
          quote: "Chưa có thông số Size / chiều cao, cân nặng trong bài viết",
          policyCode: "ĐB-08",
          isMissingField: true
        });
        markPolicyTriggered("ĐB-08", "missing");
        appendedLines.push({
          prefix: "Kích cỡ tham khảo",
          placeholder: "[Bổ sung bảng size S/M/L/XL kèm chiều cao và cân nặng tham khảo]"
        });
        comparisonRows.push({
          field: "Bảng kích cỡ (Size)",
          imageVal: "Không thể hiện trên mặt áo",
          textVal: "Chưa cung cấp",
          status: "missing",
          statusText: "Thiếu"
        });
      }
    } else if (category === "cosmetics") {
      var hasOriginPlaceholder = /\[Bổ sung[^\]]*xuất\s*xứ[^\]]*\]/i.test(combined);
      var hasExpiryPlaceholder = /\[Bổ sung[^\]]*hạn\s*sử\s*dụng[^\]]*\]/i.test(combined);

      var textWithoutPlaceholders = combined.replace(/\[Bổ sung[^\]]*\]/g, "");
      var hasRealOrigin =
        /(xuất\s*xứ\s*[:\-]?\s*\S+|sản\s*xuất\s*tại|made\s*in|hàn\s*quốc|nhật\s*bản|pháp|việt\s*nam|mỹ|đức)/i.test(
          textWithoutPlaceholders
        ) && !/xuất\s*xứ\s*:\s*$/im.test(textWithoutPlaceholders);

      var hasRealExpiry =
        /(hạn\s*sử\s*dụng\s*[:\-]?\s*\S+|hsd\s*[:\-]?\s*\S+|\d+\s*tháng\s*kể\s*từ|sau\s*khi\s*mở\s*nắp)/i.test(
          textWithoutPlaceholders
        ) && !/hạn\s*sử\s*dụng\s*:\s*$/im.test(textWithoutPlaceholders);

      if (!hasRealOrigin && !hasOriginPlaceholder) {
        appendedLines.push({
          prefix: "Xuất xứ",
          placeholder: "[Bổ sung nước sản xuất / xuất xứ thương hiệu]"
        });
      }
      if (!hasRealExpiry && !hasExpiryPlaceholder) {
        appendedLines.push({
          prefix: "Hạn sử dụng",
          placeholder: "[Bổ sung hạn sử dụng, ví dụ: 36 tháng kể từ ngày sản xuất]"
        });
      }

      if (hasRealOrigin && hasRealExpiry) {
        markPolicyTriggered("ĐB-09", "pass");
        comparisonRows.push({
          field: "Xuất xứ & Hạn sử dụng",
          imageVal: "In ở mặt sau vỏ hộp",
          textVal: "Đã công bố đầy đủ xuất xứ & HSD",
          status: "match",
          statusText: "Khớp"
        });
      } else if ((hasOriginPlaceholder || hasRealOrigin) && (hasExpiryPlaceholder || hasRealExpiry)) {
        markPolicyTriggered("ĐB-09", "missing");
        comparisonRows.push({
          field: "Xuất xứ & Hạn sử dụng",
          imageVal: "In ở mặt sau vỏ hộp",
          textVal: "Đang chờ điền thực tế vào thẻ [Bổ sung ...]",
          status: "missing",
          statusText: "Thiếu"
        });
      } else {
        var missingNames = [];
        if (!hasRealOrigin && !hasOriginPlaceholder) missingNames.push("Xuất xứ");
        if (!hasRealExpiry && !hasExpiryPlaceholder) missingNames.push("Hạn sử dụng");

        issues.push({
          bucket: "missing",
          severity: "warning",
          severityLabel: "Cần bổ sung",
          typeLabel: "Thiếu thông tin bắt buộc ngành Mỹ phẩm (" + missingNames.join(" & ") + ")",
          explanation:
            "Sản phẩm chăm sóc da bắt buộc phải ghi rõ nước xuất xứ và hạn sử dụng trong phần mô tả. Thiếu hai mục này bài đăng dễ bị giữ lại ở bước kiểm duyệt hồ sơ ngành hàng.",
          quote: "Chưa tìm thấy mục " + missingNames.join(" và ") + " trong mô tả sản phẩm",
          policyCode: "ĐB-09",
          isMissingField: true
        });
        markPolicyTriggered("ĐB-09", "missing");
        comparisonRows.push({
          field: "Xuất xứ & Hạn sử dụng",
          imageVal: "In ở mặt sau vỏ hộp",
          textVal: "Chưa cung cấp (" + missingNames.join(", ") + ")",
          status: "missing",
          statusText: "Thiếu"
        });
      }
    } else if (category === "homeware") {
      var hasWarrantyPlaceholder = /\[Bổ sung[^\]]*bảo\s*hành[^\]]*\]/i.test(combined);
      var cleanNoPh = combined.replace(/\[Bổ sung[^\]]*\]/g, "");
      var hasRealWarranty =
        /(bảo\s*hành\s*(?:\d+|lỗi|giữ\s*nhiệt)|1\s*đổi\s*1|đổi\s*mới\s*trong\s*\d+\s*ngày)/i.test(cleanNoPh);

      if (hasRealWarranty) {
        markPolicyTriggered("ĐB-10", "pass");
        comparisonRows.push({
          field: "Chính sách bảo hành",
          imageVal: "Theo quy định của gian hàng",
          textVal: "Đã nêu rõ điều kiện bảo hành / đổi trả",
          status: "match",
          statusText: "Khớp"
        });
      } else if (hasWarrantyPlaceholder) {
        markPolicyTriggered("ĐB-10", "missing");
        comparisonRows.push({
          field: "Chính sách bảo hành",
          imageVal: "Theo quy định của gian hàng",
          textVal: "Đang chờ điền thời hạn vào thẻ [Bổ sung ...]",
          status: "missing",
          statusText: "Thiếu"
        });
      } else {
        issues.push({
          bucket: "missing",
          severity: "warning",
          severityLabel: "Cần bổ sung",
          typeLabel: "Thiếu chính sách bảo hành / đổi mới lỗi giữ nhiệt",
          explanation:
            "Đồ gia dụng và bình giữ nhiệt cần nêu rõ thời gian bảo hành hoặc điều kiện đổi mới khi sản phẩm lỗi tỏa nhiệt ra vỏ bình, giúp khách yên tâm chốt đơn và làm căn cứ xử lý sau bán.",
          quote: "Chưa có mục Chính sách bảo hành trong bài mô tả",
          policyCode: "ĐB-10",
          isMissingField: true
        });
        markPolicyTriggered("ĐB-10", "missing");
        appendedLines.push({
          prefix: "Chính sách bảo hành",
          placeholder: "[Bổ sung thời hạn và điều kiện bảo hành/đổi mới khi lỗi giữ nhiệt]"
        });
        comparisonRows.push({
          field: "Chính sách bảo hành",
          imageVal: "Theo quy định của gian hàng",
          textVal: "Chưa cung cấp",
          status: "missing",
          statusText: "Thiếu"
        });
      }
    }

    if (hasUnfilledPlaceholders) {
      issues.push({
        bucket: "missing",
        severity: "warning",
        severityLabel: "Cần bổ sung",
        typeLabel: "Điền nốt thông tin thực tế của shop vào chỗ trống đánh dấu",
        explanation:
          "Hệ thống không tự bịa số liệu của gian hàng. Bạn hãy thay thế phần " +
          placeholderMatches.join(", ") +
          " ở cột bên trái bằng thông số thật của sản phẩm để đạt trọn vẹn 100/100 điểm.",
        quote: placeholderMatches.join(" · "),
        policyCode: null,
        isPlaceholderReminder: true
      });
    }

    issues.sort(function (a, b) {
      var rankA = a.severity === "critical" ? 0 : 1;
      var rankB = b.severity === "critical" ? 0 : 1;
      return rankA - rankB;
    });

    var mismatchCount = 0;
    var policyCount = 0;
    var missingCount = 0;

    for (var idx = 0; idx < issues.length; idx++) {
      if (issues[idx].bucket === "mismatch") mismatchCount++;
      else if (issues[idx].bucket === "policy") policyCount++;
      else if (issues[idx].bucket === "missing") missingCount++;
    }

    var penalty = 0;
    penalty += mismatchCount * 26;
    penalty += policyCount * 20;
    for (var mIdx = 0; mIdx < issues.length; mIdx++) {
      if (issues[mIdx].bucket === "missing") {
        penalty += issues[mIdx].isPlaceholderReminder ? 8 : 12;
      }
    }

    var score = Math.max(15, Math.min(100, 100 - penalty));
    if (issues.length === 0) {
      score = 100;
    }

    var statusLabel = "Đạt chuẩn đăng bán";
    var statusTone = "success";
    var headlineMsg =
      "Tin đăng minh bạch, thông số khớp hoàn toàn với hình ảnh và tuân thủ đầy đủ quy định ngành hàng.";

    if (mismatchCount > 0 || policyCount > 0 || score < 65) {
      statusLabel = "Cần chỉnh sửa trước khi đăng";
      statusTone = "danger";
      headlineMsg =
        "Phát hiện điểm sai lệch so với ảnh sản phẩm hoặc từ ngữ vi phạm quy định sàn. Nên chỉnh sửa ngay để tránh khóa bài và hoàn đơn.";
    } else if (missingCount > 0 && !hasUnfilledPlaceholders) {
      statusLabel = "Nên bổ sung thông tin";
      statusTone = "warning";
      headlineMsg =
        "Không có vi phạm quy định, nhưng bài viết còn thiếu thông tin ngành hàng quan trọng giúp giảm tỷ lệ khách đổi trả.";
    } else if (hasUnfilledPlaceholders) {
      statusLabel = "Đạt chuẩn đăng bán";
      statusTone = "success";
      headlineMsg =
        "Mọi lỗi lệch ảnh và từ khóa vi phạm đã được gỡ bỏ. Chỉ còn điền nốt số liệu thật vào chỗ trống [Bổ sung ...] trước khi đăng.";
    }

    var rewrittenTitleObj = buildRewrittenOutputs(title, titleEdits, []);
    var rewrittenDescObj = buildRewrittenOutputs(desc, descEdits, appendedLines);

    var hasActionableChanges =
      rewrittenTitleObj.cleanText !== title || rewrittenDescObj.cleanText !== desc;

    var catPolicyCodes = (DATA.categories[category] && DATA.categories[category].relatedPolicies) || [];
    var retrievedCodes = [];

    function pushUniqueCode(c) {
      if (c && DATA.policies[c] && retrievedCodes.indexOf(c) === -1) {
        retrievedCodes.push(c);
      }
    }

    for (var pKey in triggeredPoliciesMap) {
      if (Object.prototype.hasOwnProperty.call(triggeredPoliciesMap, pKey)) {
        pushUniqueCode(pKey);
      }
    }
    for (var cp = 0; cp < catPolicyCodes.length; cp++) {
      pushUniqueCode(catPolicyCodes[cp]);
    }

    var retrievedPolicies = retrievedCodes.slice(0, 4).map(function (code) {
      var p = DATA.policies[code];
      var st = triggeredPoliciesMap[code] || "pass";
      return {
        code: p.code,
        title: p.title,
        clause: p.clause,
        status: st
      };
    });

    return {
      score: score,
      statusLabel: statusLabel,
      statusTone: statusTone,
      headlineMsg: headlineMsg,
      counts: {
        mismatch: mismatchCount,
        policy: policyCount,
        missing: missingCount
      },
      issues: issues,
      proposedTitle: rewrittenTitleObj.cleanText,
      proposedDescription: rewrittenDescObj.cleanText,
      titleChanged: rewrittenTitleObj.cleanText !== title,
      diffTitleHtml: rewrittenTitleObj.diffHtml,
      diffDescHtml: rewrittenDescObj.diffHtml,
      hasActionableChanges: hasActionableChanges,
      hasUnfilledPlaceholders: hasUnfilledPlaceholders,
      comparisonRows: comparisonRows,
      retrievedPolicies: retrievedPolicies
    };
  }

  function renderPipelineStepsUI(activeStepIndex) {
    var steps = DATA.pipelineSteps;
    var html = "";

    for (var i = 0; i < steps.length; i++) {
      var rowClass = "pipeline-step-row";
      var badgeClass = "step-state-badge step-state-pending";
      var statusText = "Đang chờ";

      if (i < activeStepIndex) {
        rowClass += " is-done";
        badgeClass = "step-state-badge step-state-done";
        statusText = "Hoàn tất";
      } else if (i === activeStepIndex) {
        rowClass += " is-running";
        badgeClass = "step-state-badge step-state-running";
        statusText = "Đang xử lý...";
      }

      html +=
        '<li class="' +
        rowClass +
        '">' +
        '<span class="' +
        badgeClass +
        '">' +
        (i + 1) +
        "</span>" +
        '<div class="pipeline-step-body">' +
        '<div class="pipeline-step-label">' +
        escapeHtml(steps[i].label) +
        "</div>" +
        '<div class="pipeline-step-detail">' +
        escapeHtml(steps[i].detail) +
        "</div>" +
        "</div>" +
        '<span class="pipeline-step-status-tag">' +
        statusText +
        "</span>" +
        "</li>";
    }

    dom.pipelineStepsList.innerHTML = html;
  }

  function runInspectionFlow(options) {
    var opts = options || {};
    var isQuickRecheck = Boolean(opts.quickRecheck);
    var totalDurationMs = isQuickRecheck ? 1200 : 2500;
    var stepInterval = Math.round(totalDurationMs / 4);

    clearAllTimers();
    state.isRunning = true;
    dom.dirtyIndicator.classList.add("is-hidden");

    dom.btnRunCheck.disabled = true;
    dom.btnRunCheckLabel.textContent = "Đang kiểm tra...";

    dom.panelIdle.classList.add("is-hidden");
    dom.panelReport.classList.add("is-hidden");
    dom.panelLoading.classList.remove("is-hidden");

    dom.loadingTitle.textContent = isQuickRecheck
      ? "Đang kiểm tra lại bản mô tả vừa cập nhật..."
      : "Đang rà soát nội dung và hình ảnh tin đăng...";
    dom.loadingSubtitle.textContent = isQuickRecheck
      ? "Xác nhận lại độ khớp hình ảnh và các điều khoản ngành hàng"
      : "Thực hiện tuần tự qua 4 lớp kiểm tra độc lập";

    var progressStops = [18, 45, 74, 94];

    for (var s = 0; s < 4; s++) {
      (function (stepIdx) {
        var tid = setTimeout(function () {
          dom.loadingStepCounter.textContent = "Bước " + (stepIdx + 1) + "/4";
          dom.pipelineProgressBar.style.width = progressStops[stepIdx] + "%";
          renderPipelineStepsUI(stepIdx);
        }, stepIdx * stepInterval);
        state.timers.push(tid);
      })(s);
    }

    var doneTickTimer = setTimeout(function () {
      dom.loadingStepCounter.textContent = "Hoàn tất 4/4";
      dom.pipelineProgressBar.style.width = "100%";
      renderPipelineStepsUI(4);
    }, totalDurationMs - 140);
    state.timers.push(doneTickTimer);

    var finishTimer = setTimeout(function () {
      var report = analyzeListing({
        category: dom.inputCategory.value,
        title: dom.inputTitle.value.trim(),
        description: dom.inputDescription.value.trim(),
        visual: getEffectiveVisualAttributes()
      });

      state.isRunning = false;
      state.hasReport = true;
      state.currentReport = report;
      state.lastCheckedSignature = getCurrentSignature();

      dom.btnRunCheck.disabled = false;
      dom.btnRunCheckLabel.textContent = "Kiểm tra lại tin đăng";

      renderReportView(report);
      dom.panelLoading.classList.add("is-hidden");
      dom.panelReport.classList.remove("is-hidden");
      updateCountersAndDirtyState();
    }, totalDurationMs + 80);
    state.timers.push(finishTimer);
  }

  function renderReportView(report) {
    dom.scoreNumber.textContent = String(report.score);
    dom.scoreRingBox.className =
      "score-badge-box " +
      (report.statusTone === "danger"
        ? "score-low"
        : report.statusTone === "warning"
        ? "score-medium"
        : "score-high");

    dom.statusPill.textContent = report.statusLabel;
    dom.statusPill.className = "status-pill status-" + report.statusTone;
    dom.scoreHeadlineMsg.textContent = report.headlineMsg;

    dom.scoreMeterFill.style.width = report.score + "%";
    dom.scoreMeterFill.className = "score-meter-fill meter-" + report.statusTone;

    dom.countMismatch.textContent = String(report.counts.mismatch);
    dom.countPolicy.textContent = String(report.counts.policy);
    dom.countMissing.textContent = String(report.counts.missing);

    dom.counterCardMismatch.className =
      "metric-counter-box " + (report.counts.mismatch > 0 ? "has-danger" : "is-clean");
    dom.counterCardPolicy.className =
      "metric-counter-box " + (report.counts.policy > 0 ? "has-danger" : "is-clean");
    dom.counterCardMissing.className =
      "metric-counter-box " + (report.counts.missing > 0 ? "has-warning" : "is-clean");

    if (report.issues.length === 0) {
      dom.issuesTotalBadge.textContent = "0 lỗi phát hiện";
      dom.issuesListContainer.innerHTML =
        '<div class="all-pass-banner">' +
        "<div>" +
        "<strong>Tin đăng hoàn chỉnh (100/100 điểm)</strong>" +
        "<p>Hình ảnh sản phẩm, thông số định lượng và nội dung mô tả đã đồng nhất hoàn toàn, không còn chỗ trống hay từ ngữ vi phạm quy định sàn.</p>" +
        "</div>" +
        "</div>";
    } else {
      dom.issuesTotalBadge.textContent = report.issues.length + " mục cần lưu ý";
      var issuesHtml = "";

      for (var i = 0; i < report.issues.length; i++) {
        var item = report.issues[i];
        var isCrit = item.severity === "critical";
        var cardSevCls = isCrit ? "severity-critical" : "severity-warning";
        var badgeSevCls = isCrit ? "badge-critical" : "badge-warning";
        var quoteSpanCls = isCrit ? "quote-highlight-danger" : "quote-highlight-warning";
        var quotePrefix = item.isMissingField
          ? "Trạng thái kiểm tra:"
          : item.isPlaceholderReminder
          ? "Chỗ trống cần điền tay:"
          : "Trích từ bài viết gốc:";

        var policyBlockHtml = "";
        if (item.policyCode && DATA.policies[item.policyCode]) {
          var pol = DATA.policies[item.policyCode];
          policyBlockHtml =
            '<div class="policy-citation-box">' +
            '<span class="policy-citation-title">' +
            escapeHtml(pol.code + ": " + pol.title) +
            "</span>" +
            '<p class="policy-citation-clause">' +
            escapeHtml(pol.clause) +
            "</p>" +
            "</div>";
        }

        issuesHtml +=
          '<article class="issue-card ' +
          cardSevCls +
          '">' +
          '<div class="issue-card-top">' +
          '<span class="severity-badge ' +
          badgeSevCls +
          '">' +
          escapeHtml(item.severityLabel) +
          "</span>" +
          '<span class="issue-type-title">' +
          escapeHtml(item.typeLabel) +
          "</span>" +
          "</div>" +
          '<p class="issue-explanation">' +
          escapeHtml(item.explanation) +
          "</p>" +
          '<div class="issue-quote-box">' +
          '<span class="issue-quote-label">' +
          quotePrefix +
          "</span>" +
          '<span class="' +
          quoteSpanCls +
          '">' +
          escapeHtml(item.quote) +
          "</span>" +
          "</div>" +
          policyBlockHtml +
          "</article>";
      }

      dom.issuesListContainer.innerHTML = issuesHtml;
    }

    if (report.titleChanged) {
      dom.diffTitleBox.classList.remove("is-hidden");
      dom.diffTitleContent.innerHTML = report.diffTitleHtml;
    } else {
      dom.diffTitleBox.classList.add("is-hidden");
      dom.diffTitleContent.innerHTML = "";
    }

    dom.diffDescriptionContent.innerHTML = report.diffDescHtml;

    var cleanExportText = report.titleChanged
      ? report.proposedTitle + "\n\n" + report.proposedDescription
      : report.proposedDescription;
    dom.cleanDescriptionContent.textContent = cleanExportText;

    if (report.hasActionableChanges) {
      dom.btnApplyAndRecheck.classList.remove("is-hidden");
      dom.btnApplyLabel.textContent = "Áp dụng bản đề xuất & Kiểm tra lại";
      dom.btnQuickFillPlaceholders.classList.add("is-hidden");
      dom.rewriteFooterHint.textContent =
        "Tự động cập nhật bản sửa sang cột bên trái và chạy rà soát lại ngay (~1.2 giây).";
      switchDiffTab("diff");
    } else if (report.hasUnfilledPlaceholders) {
      dom.btnApplyAndRecheck.classList.add("is-hidden");
      dom.btnQuickFillPlaceholders.classList.remove("is-hidden");
      dom.rewriteFooterHint.textContent =
        "Bản đề xuất đã được áp dụng! Bạn có thể tự sửa phần [Bổ sung ...] ở cột trái rồi bấm Kiểm tra lại, hoặc bấm nút bên cạnh để điền thử số liệu mẫu.";
      switchDiffTab("clean");
    } else {
      dom.btnApplyAndRecheck.classList.add("is-hidden");
      dom.btnQuickFillPlaceholders.classList.add("is-hidden");
      dom.rewriteFooterHint.textContent =
        "Nội dung ở cột trái đã khớp hoàn toàn và đạt 100/100 điểm chuẩn đăng bán.";
      switchDiffTab("clean");
    }

    renderBackstageComparison(report);
  }

  function renderBackstageComparison(report) {
    dom.backstageSummaryTag.textContent =
      report.comparisonRows.length +
      " thuộc tính đối chiếu · " +
      report.retrievedPolicies.length +
      " điều khoản truy xuất";

    var rowsHtml = "";
    for (var i = 0; i < report.comparisonRows.length; i++) {
      var r = report.comparisonRows[i];
      var stClass =
        r.status === "match"
          ? "cmp-match"
          : r.status === "conflict"
          ? "cmp-conflict"
          : "cmp-missing";

      rowsHtml +=
        "<tr>" +
        "<td><strong>" +
        escapeHtml(r.field) +
        "</strong></td>" +
        "<td>" +
        escapeHtml(r.imageVal) +
        "</td>" +
        "<td>" +
        escapeHtml(r.textVal) +
        "</td>" +
        '<td><span class="cmp-status-tag ' +
        stClass +
        '">' +
        escapeHtml(r.statusText) +
        "</span></td>" +
        "</tr>";
    }
    dom.comparisonTableBody.innerHTML = rowsHtml;

    var polHtml = "";
    for (var j = 0; j < report.retrievedPolicies.length; j++) {
      var p = report.retrievedPolicies[j];
      var pBadgeCls =
        p.status === "conflict"
          ? "cmp-conflict"
          : p.status === "missing"
          ? "cmp-missing"
          : "cmp-match";
      var pBadgeText =
        p.status === "conflict"
          ? "Phát hiện vi phạm"
          : p.status === "missing"
          ? "Thiếu thông tin"
          : "Đạt yêu cầu";

      polHtml +=
        '<div class="retrieved-policy-item">' +
        '<div class="retrieved-policy-head">' +
        '<span class="retrieved-policy-code">' +
        escapeHtml(p.code + " · " + p.title) +
        "</span>" +
        '<span class="cmp-status-tag ' +
        pBadgeCls +
        '">' +
        pBadgeText +
        "</span>" +
        "</div>" +
        '<p class="retrieved-policy-desc">' +
        escapeHtml(p.clause) +
        "</p>" +
        "</div>";
    }
    dom.retrievedPoliciesList.innerHTML = polHtml;
  }

  function switchDiffTab(tabName) {
    state.activeDiffTab = tabName;
    for (var i = 0; i < dom.diffTabs.length; i++) {
      var btn = dom.diffTabs[i];
      var isMatch = btn.getAttribute("data-diff-tab") === tabName;
      btn.classList.toggle("is-active", isMatch);
    }
    dom.diffPaneDiff.classList.toggle("is-hidden", tabName !== "diff");
    dom.diffPaneClean.classList.toggle("is-hidden", tabName !== "clean");
  }

  function setBackstageExpanded(expanded) {
    dom.btnToggleBackstage.setAttribute("aria-expanded", expanded ? "true" : "false");
    dom.backstageDrawerBody.classList.toggle("is-hidden", !expanded);
    if (dom.backstageToggleText) {
      dom.backstageToggleText.textContent = expanded ? "Thu gọn" : "Mở";
    }
  }

  function flashEditorFields(includeTitle) {
    if (includeTitle) {
      dom.inputTitle.classList.remove("field-updated-flash");
      void dom.inputTitle.offsetWidth;
      dom.inputTitle.classList.add("field-updated-flash");
    }
    dom.inputDescription.classList.remove("field-updated-flash");
    void dom.inputDescription.offsetWidth;
    dom.inputDescription.classList.add("field-updated-flash");
  }

  function handleApplyProposedAndRecheck() {
    if (!state.currentReport || state.isRunning) return;

    var titleChanged = state.currentReport.titleChanged;
    if (titleChanged) {
      dom.inputTitle.value = state.currentReport.proposedTitle;
    }
    dom.inputDescription.value = state.currentReport.proposedDescription;

    flashEditorFields(titleChanged);
    updateCountersAndDirtyState();
    showToast("Đã cập nhật bản mô tả đề xuất sang cột soạn thảo");

    runInspectionFlow({ quickRecheck: true });
  }

  function handleQuickFillPlaceholders() {
    if (state.isRunning) return;
    var sample = getActiveSample();
    var currentDesc = dom.inputDescription.value;
    var updated = currentDesc;

    if (sample && sample.quickFillExample) {
      if (sample.quickFillExample.replacements) {
        for (var i = 0; i < sample.quickFillExample.replacements.length; i++) {
          var pair = sample.quickFillExample.replacements[i];
          updated = updated.replace(pair.target, pair.value);
        }
      } else if (sample.quickFillExample.placeholder && sample.quickFillExample.sampleValue) {
        updated = updated.replace(
          sample.quickFillExample.placeholder,
          sample.quickFillExample.sampleValue
        );
      }
    }

    updated = updated
      .replace(
        /\[Bổ sung[^\]]*size[^\]]*\]/gi,
        "Size M (50-62kg), Size L (63-74kg), Size XL (75-86kg)"
      )
      .replace(/\[Bổ sung[^\]]*xuất\s*xứ[^\]]*\]/gi, "Hàn Quốc")
      .replace(
        /\[Bổ sung[^\]]*hạn\s*sử\s*dụng[^\]]*\]/gi,
        "36 tháng kể từ ngày sản xuất"
      )
      .replace(
        /\[Bổ sung[^\]]*bảo\s*hành[^\]]*\]/gi,
        "Đổi mới trong 15 ngày nếu lỗi rò nước hoặc tỏa nhiệt ra vỏ bình; bảo hành 6 tháng"
      )
      .replace(/\[Bổ sung[^\]]*\]/g, "Đã cập nhật đầy đủ thông tin thực tế tại kho");

    dom.inputDescription.value = updated;
    flashEditorFields(false);
    updateCountersAndDirtyState();
    showToast("Đã điền thông tin thực tế vào chỗ trống");

    runInspectionFlow({ quickRecheck: true });
  }

  function copyCleanDescription() {
    var text = dom.cleanDescriptionContent.textContent || "";
    if (!text) return;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          showToast("Đã sao chép");
        },
        function () {
          fallbackCopyText(text);
        }
      );
    } else {
      fallbackCopyText(text);
    }
  }

  function fallbackCopyText(text) {
    var temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.left = "-9999px";
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand("copy");
      showToast("Đã sao chép");
    } catch (err) {
      showToast("Không thể sao chép tự động");
    }
    document.body.removeChild(temp);
  }

  function handleImageFileSelected(file) {
    if (!file || !file.type || file.type.indexOf("image/") !== 0) {
      showToast("Vui lòng chọn tệp hình ảnh hợp lệ (.jpg, .png, .webp, .svg)");
      return;
    }

    var reader = new FileReader();
    reader.onload = function (ev) {
      state.customImage = {
        dataUrl: ev.target.result,
        fileName: file.name,
        visualAttributes: buildCustomVisualAttributes(file.name)
      };

      dom.imagePreview.src = ev.target.result;
      dom.imagePreview.alt = "Ảnh tải lên: " + file.name;
      dom.imageSourceTag.textContent = "Ảnh tải từ máy";
      dom.imageCaptionText.textContent = "Tệp đã chọn: " + file.name;
      dom.btnRestoreSampleImg.classList.remove("is-hidden");

      renderVisualSummaryChips();
      updateCountersAndDirtyState();
      showToast("Đã tải ảnh sản phẩm mới lên khung xem trước");
    };
    reader.readAsDataURL(file);
  }

  function restoreSampleImage() {
    var sample = getActiveSample();
    state.customImage = null;
    dom.inputImageFile.value = "";
    dom.imagePreview.src = sample.imageSrc;
    dom.imagePreview.alt = sample.imageCaption;
    dom.imageSourceTag.textContent = "Ảnh mẫu đối chiếu";
    dom.imageCaptionText.textContent = sample.imageCaption;
    dom.btnRestoreSampleImg.classList.add("is-hidden");

    renderVisualSummaryChips();
    updateCountersAndDirtyState();
  }

  function switchPageView(targetView) {
    state.activeView = targetView;
    for (var i = 0; i < dom.navTabs.length; i++) {
      var tab = dom.navTabs[i];
      var isCurrent = tab.getAttribute("data-view-target") === targetView;
      tab.classList.toggle("is-active", isCurrent);
    }

    var isChecker = targetView === "checker";
    dom.viewChecker.classList.toggle("is-active", isChecker);
    dom.viewChecker.classList.toggle("is-hidden", !isChecker);

    dom.viewHow.classList.toggle("is-active", !isChecker);
    dom.viewHow.classList.toggle("is-hidden", isChecker);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindEvents() {
    for (var i = 0; i < dom.navTabs.length; i++) {
      dom.navTabs[i].addEventListener("click", function () {
        var target = this.getAttribute("data-view-target");
        if (target) {
          switchPageView(target);
        }
      });
    }

    for (var j = 0; j < dom.jumpSampleBtns.length; j++) {
      dom.jumpSampleBtns[j].addEventListener("click", function () {
        var sampleId = this.getAttribute("data-jump-sample");
        if (sampleId) {
          loadSample(sampleId);
          switchPageView("checker");
        }
      });
    }

    dom.btnResetSample.addEventListener("click", function () {
      loadSample(state.activeSampleId);
      showToast("Đã khôi phục nội dung mẫu ban đầu");
    });

    dom.inputTitle.addEventListener("input", updateCountersAndDirtyState);
    dom.inputDescription.addEventListener("input", updateCountersAndDirtyState);
    dom.inputCategory.addEventListener("change", updateCountersAndDirtyState);

    for (var k = 0; k < dom.testPhraseChips.length; k++) {
      dom.testPhraseChips[k].addEventListener("click", function () {
        var phrase = this.getAttribute("data-insert-phrase");
        if (!phrase) return;
        var cur = dom.inputDescription.value;
        var needsSpace = cur.length > 0 && !/\s$/.test(cur);
        dom.inputDescription.value = cur + (needsSpace ? "\n" : "") + phrase.trim();
        dom.inputDescription.focus();
        flashEditorFields(false);
        updateCountersAndDirtyState();
        showToast("Đã chèn câu thử nghiệm - bấm Kiểm tra tin đăng để xem kết quả");
      });
    }

    dom.inputImageFile.addEventListener("change", function () {
      if (this.files && this.files[0]) {
        handleImageFileSelected(this.files[0]);
      }
    });

    dom.btnRestoreSampleImg.addEventListener("click", restoreSampleImage);

    dom.dropzoneArea.addEventListener("dragover", function (ev) {
      ev.preventDefault();
      dom.dropzoneArea.classList.add("is-dragover");
    });

    dom.dropzoneArea.addEventListener("dragleave", function () {
      dom.dropzoneArea.classList.remove("is-dragover");
    });

    dom.dropzoneArea.addEventListener("drop", function (ev) {
      ev.preventDefault();
      dom.dropzoneArea.classList.remove("is-dragover");
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]) {
        handleImageFileSelected(ev.dataTransfer.files[0]);
      }
    });

    dom.btnRunCheck.addEventListener("click", function () {
      runInspectionFlow({ quickRecheck: false });
    });

    dom.btnIdleStart.addEventListener("click", function () {
      runInspectionFlow({ quickRecheck: false });
    });

    for (var d = 0; d < dom.diffTabs.length; d++) {
      dom.diffTabs[d].addEventListener("click", function () {
        var tabName = this.getAttribute("data-diff-tab");
        if (tabName) {
          switchDiffTab(tabName);
        }
      });
    }

    dom.btnCopyClean.addEventListener("click", copyCleanDescription);

    dom.btnApplyAndRecheck.addEventListener("click", handleApplyProposedAndRecheck);
    dom.btnQuickFillPlaceholders.addEventListener("click", handleQuickFillPlaceholders);

    dom.btnToggleBackstage.addEventListener("click", function () {
      var isExpanded = dom.btnToggleBackstage.getAttribute("aria-expanded") === "true";
      setBackstageExpanded(!isExpanded);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    cacheDom();
    bindEvents();
    loadSample(DATA.samples[0].id);
  });
})();
