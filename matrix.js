/* ============================================================
   雙軸座標圖
   ============================================================ */

let characters = getCharacters();
let matrixAxes = loadMatrixAxes();

let currentXAxisId = matrixAxes[0]?.id || "";
let currentYAxisId = matrixAxes[1]?.id || matrixAxes[0]?.id || "";

let isMatrixDragEnabled = false;
let matrixSearchQuery = "";
let matrixLastDragMovedAt = 0;

const MATRIX_LABEL_STORAGE_KEY = "oc_matrix_label_positions";
const MATRIX_DIAGONAL_STORAGE_KEY = "oc_matrix_show_diagonal";
const MATRIX_SVG_NS = "http://www.w3.org/2000/svg";

let matrixLabelPositions = loadMatrixLabelPositions();
let matrixShowDiagonal = loadMatrixDiagonalSetting();


document.addEventListener("DOMContentLoaded", () => {
    renderMatrixView();
});


/* ============================================================
   儲存與載入設定
   ============================================================ */

function loadMatrixAxes() {
    try {
        const raw = localStorage.getItem("oc_matrix_axes");

        if (raw) {
            const saved = JSON.parse(raw);

            if (Array.isArray(saved) && saved.length >= 2) {
                return saved;
            }
        }
    } catch (error) {
        console.error("讀取座標軸失敗：", error);
    }

    const defaults = [
        {
            id: "axis_1",
            leftTop: "理性",
            rightBottom: "感性"
        },
        {
            id: "axis_2",
            leftTop: "秩序",
            rightBottom: "混沌"
        }
    ];

    localStorage.setItem(
        "oc_matrix_axes",
        JSON.stringify(defaults)
    );

    return defaults;
}


function saveMatrixAxes() {
    localStorage.setItem(
        "oc_matrix_axes",
        JSON.stringify(matrixAxes)
    );
}


function loadMatrixLabelPositions() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(MATRIX_LABEL_STORAGE_KEY) || "{}"
        );

        return saved && typeof saved === "object" ? saved : {};
    } catch (error) {
        console.error("讀取角色名稱位置失敗：", error);
        return {};
    }
}


function saveMatrixLabelPositions() {
    localStorage.setItem(
        MATRIX_LABEL_STORAGE_KEY,
        JSON.stringify(matrixLabelPositions)
    );
}


function removeMatrixEmoji(value) {
    return String(value ?? "").replace(
        /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*|\p{Regional_Indicator}{2}/gu,
        ""
    );
}


function normalizeMatrixCharacterName(value) {
    return removeMatrixEmoji(value).trim();
}


/* ============================================================
   拖移模式開關
   ============================================================ */

function toggleMatrixDragLock() {
    isMatrixDragEnabled = !isMatrixDragEnabled;

    const btn = document.getElementById("dragLockBtn");

    if (btn) {
        btn.innerText = isMatrixDragEnabled
            ? "拖移模式啟用中"
            : "啟用拖移編輯";

        btn.style.backgroundColor = isMatrixDragEnabled
            ? "var(--text)"
            : "var(--surface)";

        btn.style.color = isMatrixDragEnabled
            ? "var(--bg)"
            : "var(--text)";
    }

    drawMatrixChart();
}


/* ============================================================
   取得角色座標
   空值回傳 null，不再自動轉成 50
   ============================================================ */

function getMatrixValue(char, axisId) {
    if (!char.matrixValues ||
        char.matrixValues[axisId] === undefined ||
        char.matrixValues[axisId] === null ||
        char.matrixValues[axisId] === "") {
        return null;
    }

    const value = Number(char.matrixValues[axisId]);

    if (!Number.isFinite(value)) return null;

    return Math.max(0, Math.min(100, value));
}


function getMatrixDisplayValue(char, axisId) {
    const value = getMatrixValue(char, axisId);
    return value === null ? 50 : value;
}


/* ============================================================
   SVG 工具
   ============================================================ */

function createMatrixSvgElement(name, attributes = {}) {
    const element = document.createElementNS(MATRIX_SVG_NS, name);

    Object.entries(attributes).forEach(([key, value]) => {
        element.setAttribute(key, String(value));
    });

    return element;
}


/* ============================================================
   名稱位置識別
   ============================================================ */

function getMatrixLabelPositionKey(char) {
    return [
        String(char.id),
        String(currentXAxisId),
        String(currentYAxisId)
    ].join("::");
}


function getMatrixLabelPosition(char) {
    const key = getMatrixLabelPositionKey(char);
    const saved = matrixLabelPositions[key];

    if (
        saved &&
        Number.isFinite(Number(saved.x)) &&
        Number.isFinite(Number(saved.y))
    ) {
        return {
            x: Math.max(0, Math.min(100, Number(saved.x))),
            y: Math.max(0, Math.min(100, Number(saved.y)))
        };
    }

    return null;
}

/* ============================================================
   新增角色
   ============================================================ */

function addCharacterFromMatrix() {
    const defaultColor = DEFAULT_COLORS[
        characters.length % DEFAULT_COLORS.length
    ];

    const newChar = createCharacterData({
        id: Date.now().toString() + Math.random().toString(36).substring(2, 7),
        name: `新角色_${characters.length + 1}`,
        color: defaultColor,
        avatar: "",
        fullBodyAvatar: "",
        tags: [],
        quote: "",
        bio: "",
        matrixValues: {},
        radarValues: {}
    });

    characters.push(newChar);
    saveCharacters(characters);
    renderMatrixView();
}


/* ============================================================
   座標軸管理
   ============================================================ */

function reverseMatrixAxis(axisId) {
    const axis = matrixAxes.find(
        a => String(a.id) === String(axisId)
    );

    if (!axis) return;

    [axis.leftTop, axis.rightBottom] = [
        axis.rightBottom,
        axis.leftTop
    ];

    characters.forEach(char => {
        if (!char.matrixValues) return;

        const value = getMatrixValue(char, axisId);

        if (value !== null) {
            char.matrixValues[axisId] = 100 - value;
        }
    });

    // 讓已手動移動的名稱也跟著反轉的軸鏡射。
    Object.entries(matrixLabelPositions).forEach(([key, position]) => {
        const parts = key.split("::");

        if (parts.length !== 3) return;

        if (String(parts[1]) === String(axisId)) {
            position.x = 100 - Number(position.x);
        }

        if (String(parts[2]) === String(axisId)) {
            position.y = 100 - Number(position.y);
        }
    });

    saveMatrixAxes();
    saveCharacters(characters);
    saveMatrixLabelPositions();

    renderMatrixView();
}


function addNewAxisFromInput() {
    const leftInput = document.getElementById("newAxisLeftInput");
    const rightInput = document.getElementById("newAxisRightInput");

    if (!leftInput || !rightInput) return;

    const left = removeMatrixEmoji(leftInput.value).trim();
    const right = removeMatrixEmoji(rightInput.value).trim();

    if (!left || !right) {
        alert("請輸入座標軸兩端名稱！");
        return;
    }

    matrixAxes.push({
        id: `axis_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        leftTop: left,
        rightBottom: right
    });

    saveMatrixAxes();

    leftInput.value = "";
    rightInput.value = "";

    renderMatrixView();
}


function deleteMatrixAxis(axisId) {
    if (matrixAxes.length <= 2) {
        alert("最少保留兩個座標軸！");
        return;
    }

    const axis = matrixAxes.find(a => String(a.id) === String(axisId));
    if (!axis) return;

    if (!confirm(`確定要刪除「${axis.leftTop} / ${axis.rightBottom}」嗎？`)) {
        return;
    }

    matrixAxes = matrixAxes.filter(a => String(a.id) !== String(axisId));

    characters.forEach(char => {
        if (char.matrixValues) delete char.matrixValues[axisId];
    });

    Object.keys(matrixLabelPositions).forEach(key => {
        if (key.split("::").includes(String(axisId))) {
            delete matrixLabelPositions[key];
        }
    });

    ensureCurrentAxes();

    saveMatrixAxes();
    saveCharacters(characters);
    saveMatrixLabelPositions();

    renderMatrixView();
}


/* ============================================================
   常用座標軸
   ============================================================ */

const COMMON_AXES_PRESETS = [
    ["理性", "感性"],
    ["秩序", "混沌"],
    ["外向", "內向"],
    ["怪人", "常識人"],
    ["其實是怪人", "其實是常識人"],
    ["攻", "受"],
    ["胸部大", "胸部小"],
    ["現實主義", "浪漫主義"]
];


function renderCommonAxes() {
    const container = document.getElementById("commonAxesList");
    if (!container) return;

    container.innerHTML = "";

    COMMON_AXES_PRESETS.forEach(pair => {
        const btn = document.createElement("button");
        btn.className = "common-axis-btn";
        btn.textContent = `＋ ${pair[0]} / ${pair[1]}`;

        btn.onclick = () => {
            const exists = matrixAxes.some(
                axis =>
                    axis.leftTop === pair[0] &&
                    axis.rightBottom === pair[1]
            );

            if (exists) return;

            matrixAxes.push({
                id: `axis_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                leftTop: pair[0],
                rightBottom: pair[1]
            });

            saveMatrixAxes();
            renderMatrixView();
        };

        container.appendChild(btn);
    });
}

/* ============================================================
   匯出文字
   ============================================================ */

function generateExportText() {
    const headers = [
        "角色",
        ...matrixAxes.map(axis => `${axis.leftTop}/${axis.rightBottom}`),
        "標籤"
    ];

    const lines = [headers.join(" ")];

    characters.forEach(char => {
        const values = matrixAxes.map(axis => {
            const value = getMatrixValue(char, axis.id);
            return value === null ? "" : value;
        });

        const tags = Array.isArray(char.tags)
            ? char.tags.map(tag => `#${removeMatrixEmoji(tag)}`)
            : [];

        lines.push(
            [normalizeMatrixCharacterName(char.name) || "未命名", ...values, ...tags].join(" ")
        );
    });

    const area = document.getElementById("matrixIOTextarea");
    if (area) area.value = lines.join("\n");
}


async function copyExportText() {
    const area = document.getElementById("matrixIOTextarea");
    if (!area) return;

    if (!area.value) generateExportText();

    try {
        await navigator.clipboard.writeText(area.value);
        showToast("已複製匯出文字");
    } catch (error) {
        area.select();
        document.execCommand("copy");
        showToast("已複製匯出文字");
    }
}


/* ============================================================
   從文字匯入
   同名角色更新數值，不建立重複角色
   ============================================================ */
function importDataFromText() {
    const area = document.getElementById("matrixIOTextarea");
    if (!area) return;

    const text = area.value.trim();
    if (!text) return;

    const lines = text
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);

    if (lines.length < 2) {
        alert("格式不足！");
        return;
    }

    const headers = lines[0].split(/\s+/);

    if (headers[0] !== "角色") {
        alert("第一欄必須是「角色」！");
        return;
    }

    // 依照匯入標題尋找或建立座標軸
    const axisHeaders = headers
        .slice(1)
        .filter(header => header !== "標籤");

    const importedAxes = axisHeaders.map(header => {
        const normalizedHeader = header.replace(/\s*\/\s*/g, "/");

        // 尋找名稱相同的既有座標軸
        let axis = matrixAxes.find(existing => {
            const existingHeader =
                `${ existing.leftTop }/${existing.rightBottom}`
    .replace(/\s*\/\s*/g, "/");

return existingHeader === normalizedHeader;
        });

// 找不到就新增座標軸
if (!axis) {
    const separator = normalizedHeader.indexOf("/");
    const leftTop = separator >= 0
        ? normalizedHeader.slice(0, separator).trim()
        : normalizedHeader.trim();
    const rightBottom = separator >= 0
        ? normalizedHeader.slice(separator + 1).trim()
        : "";

    axis = {
        id: `axis_${Date.now()}_${Math.random()
            .toString(36).substring(2, 8)}`,
        leftTop,
        rightBottom
    };

    matrixAxes.push(axis);
}

return axis;
    });

// 儲存新增的座標軸
saveMatrixAxes();

let addedCount = 0;
let updatedCount = 0;

lines.slice(1).forEach(line => {
    const tagMatches = line.match(/#[^\s#]+/g) || [];
    const cleanLine = line.replace(/#[^\s#]+/g, "").trim();
    const parts = cleanLine.split(/\s+/);

    const name = normalizeMatrixCharacterName(parts.shift());
    if (!name) return;

    const existingChar = characters.find(
        char => normalizeMatrixCharacterName(char.name) === name
    );

    const target = existingChar || createCharacterData({
        id: Date.now().toString() +
            Math.random().toString(36).substring(2, 7),
        name,
        color: DEFAULT_COLORS[
            characters.length % DEFAULT_COLORS.length
        ],
        avatar: "",
        fullBodyAvatar: "",
        quote: "",
        bio: "",
        tags: [],
        matrixValues: {},
        radarValues: {}
    });

    target.name = name;

    if (!target.matrixValues ||
        typeof target.matrixValues !== "object") {
        target.matrixValues = {};
    }

    // 數值依照匯入標題對應的軸 ID 寫入
    importedAxes.forEach((axis, index) => {
        const raw = parts[index];

        // 空白數值不覆蓋既有資料
        if (raw === undefined || raw === "") return;

        const value = Number(raw);

        if (Number.isFinite(value)) {
            target.matrixValues[axis.id] = Math.max(
                0,
                Math.min(100, Math.round(value))
            );
        }
    });

    target.tags = [
        ...new Set(
            tagMatches
                .map(tag =>
                    removeMatrixEmoji(tag.slice(1)).trim()
                )
                .filter(Boolean)
        )
    ];

    if (existingChar) {
        updatedCount++;
    } else {
        characters.push(target);
        addedCount++;
    }
});

saveCharacters(characters);
renderMatrixView();

showToast(
    `匯入完成：新增 ${addedCount} 位、更新 ${updatedCount} 位角色`
);
}



/* ============================================================
   HTML 跳脫（供其他功能使用）
   ============================================================ */

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


function escapeHtmlAttribute(value) {
    return escapeHtml(value);
}

/* ============================================================
   整合補充功能：篩選、角色管理、隱藏座標軸、固定表格、單一對角線
   ============================================================ */

const MATRIX_FOLDER_FILTER_KEY = "oc_matrix_folder_filter";
// "__all__" = 全部，"__none__" = 未分組，其他 = 資料夾名稱
let matrixFolderFilter =
    localStorage.getItem(MATRIX_FOLDER_FILTER_KEY) || "__all__";

const MATRIX_SELECTED_TAGS_KEY = "oc_matrix_selected_tags";
let matrixSelectedTags = loadMatrixSelectedTags();
const MATRIX_TAG_MATCH_MODE_KEY = "oc_matrix_tag_match_mode";

let matrixTagMatchMode =
    localStorage.getItem(MATRIX_TAG_MATCH_MODE_KEY) === "all"
        ? "all"
        : "any";


function loadMatrixSelectedTags() {
    try {
        const value = JSON.parse(
            localStorage.getItem(MATRIX_SELECTED_TAGS_KEY) || "[]"
        );

        return Array.isArray(value) ? value : [];
    } catch (_) {
        return [];
    }
}


function saveMatrixSelectedTags() {
    localStorage.setItem(
        MATRIX_SELECTED_TAGS_KEY,
        JSON.stringify(matrixSelectedTags)
    );
}


function loadMatrixDiagonalSetting() {
    const value = localStorage.getItem(MATRIX_DIAGONAL_STORAGE_KEY);

    if (value === "up" || value === "down" || value === "none") {
        return value;
    }

    return value === "true" ? "down" : "none";
}


function saveMatrixDiagonalSetting() {
    localStorage.setItem(
        MATRIX_DIAGONAL_STORAGE_KEY,
        matrixShowDiagonal
    );
}


function getVisibleMatrixAxes() {
    return matrixAxes.filter(axis => !axis.matrixHidden);
}

const MATRIX_HIDDEN_CHARACTERS_KEY = "oc_matrix_hidden_characters";

function loadMatrixHiddenCharacterIds() {
    try {
        const ids = JSON.parse(
            localStorage.getItem(MATRIX_HIDDEN_CHARACTERS_KEY) || "[]"
        );
        return new Set(Array.isArray(ids) ? ids.map(String) : []);
    } catch (_) {
        return new Set();
    }
}

function saveMatrixHiddenCharacterIds(ids) {
    localStorage.setItem(
        MATRIX_HIDDEN_CHARACTERS_KEY,
        JSON.stringify([...ids])
    );
}

function isMatrixCharacterHidden(char) {
    return Boolean(char.matrixHidden) ||
        loadMatrixHiddenCharacterIds().has(String(char.id));
}

function matchesMatrixFolderFilter(char) {
    if (matrixFolderFilter === "__all__") return true;
    if (matrixFolderFilter === "__none__") {
        return getCharacterFolder(char) === "";
    }
    return getCharacterFolder(char) === matrixFolderFilter;
}


function matchesMatrixTagFilter(char) {
    const selected = new Set(matrixSelectedTags);
    if (selected.size === 0) return true;

    const tags = new Set(
        (Array.isArray(char.tags) ? char.tags : [])
            .map(tag => removeMatrixEmoji(tag).trim().replace(/^#+/, ""))
            .filter(Boolean)
    );

    if (matrixTagMatchMode === "all") {
        return [...selected].every(tag => tags.has(tag));
    }

    return [...selected].some(tag => tags.has(tag));
}


function getVisibleMatrixCharacters() {
    return characters.filter(char =>
        !isMatrixCharacterHidden(char) &&
        matchesMatrixFolderFilter(char) &&
        matchesMatrixTagFilter(char)
    );
}


// 數值微調表：跟圖一樣的資料夾+標籤篩選，
// 但已隱藏的角色仍列出（不然沒地方按「恢復」）。
function getMatrixTableCharacters() {
    return characters.filter(char =>
        matchesMatrixFolderFilter(char) &&
        matchesMatrixTagFilter(char)
    );
}


function renderMatrixFolderFilter() {
    const select =
        document.getElementById("matrixFolderFilterSelect");
    if (!select) return;

    const folderNames = getAllFolderNames(characters);
    const countOf = folder =>
        characters.filter(
            char => getCharacterFolder(char) === folder
        ).length;

    // 選中的資料夾不存在了就回到全部
    if (
        matrixFolderFilter !== "__all__" &&
        matrixFolderFilter !== "__none__" &&
        !folderNames.includes(matrixFolderFilter)
    ) {
        matrixFolderFilter = "__all__";
        localStorage.setItem(
            MATRIX_FOLDER_FILTER_KEY,
            matrixFolderFilter
        );
    }

    select.innerHTML = "";

    const addOption = (value, label) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        select.appendChild(option);
    };

    addOption("__all__", `全部（${characters.length}）`);
    addOption("__none__", `未分組（${countOf("")}）`);
    folderNames.forEach(folder =>
        addOption(folder, `📁 ${folder}（${countOf(folder)}）`)
    );

    select.value = matrixFolderFilter;
}


function setMatrixFolderFilter(value) {
    matrixFolderFilter = value || "__all__";
    localStorage.setItem(
        MATRIX_FOLDER_FILTER_KEY,
        matrixFolderFilter
    );
    drawMatrixChart();
    renderMatrixTable();
}


/* ============================================================
   注入樣式
   ============================================================ */

function injectMatrixStyles() {
    if (document.getElementById("matrixExtraStyles")) return;

    const style = document.createElement("style");
    style.id = "matrixExtraStyles";

    style.textContent = `
      .matrix-extra-panel {
        margin: 10px 0;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 8px;
      }

      .matrix-extra-title {
        font-weight: 700;
        margin-bottom: 8px;
      }

      .matrix-tag-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .matrix-tag-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        border: 1px solid #ddd;
        border-radius: 14px;
        font-size: 12px;
      }

      .matrix-character-admin-row,
      .matrix-axis-admin-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        padding: 7px 0;
        border-bottom: 1px solid #eee;
      }

      .matrix-character-admin-row:last-child,
      .matrix-axis-admin-row:last-child {
        border-bottom: 0;
      }

      .matrix-character-admin-row .matrix-admin-name,
      .matrix-axis-admin-row .matrix-admin-name {
        flex: 1;
        min-width: 100px;
        overflow-wrap: anywhere;
      }

      .matrix-admin-btn {
        border: 1px solid var(--border, #ccc);
        border-radius: 6px;
        background: var(--surface, #fff);
        color: var(--text, #212529);
        padding: 4px 8px;
        cursor: pointer;
        font-size: 12px;
      }

      .matrix-admin-danger {
        color: #b42318;
        border-color: #e4a6a1;
      }

      .matrix-table-scroll-wrapper {
        max-width: 100%;
        max-height: 420px;
        overflow: auto;
        position: relative;
        border: 1px solid #ddd;
        border-radius: 6px;
      }

      .matrix-table-scroll-wrapper table {
        border-collapse: separate !important;
        border-spacing: 0 !important;
        min-width: max-content;
      }

      .matrix-table-scroll-wrapper th,
      .matrix-table-scroll-wrapper td {
        background: var(--matrix-table-cell-bg, #fff);
        position: relative;
      }

      .matrix-table-scroll-wrapper thead th {
        position: sticky;
        top: 0;
        z-index: 5;
        background: var(--matrix-table-head-bg, #f4f4f4);
      }

      .matrix-table-scroll-wrapper th:first-child,
      .matrix-table-scroll-wrapper td:first-child {
        position: sticky;
        left: 0;
        z-index: 4;
        background: var(--matrix-table-cell-bg, #fff);
      }

      .matrix-table-scroll-wrapper thead th:first-child {
        z-index: 7;
        background: var(--matrix-table-head-bg, #f4f4f4);
      }

      .matrix-table-scroll-wrapper input[type=number] {
        width: 76px;
        max-width: 100%;
      }

      .matrix-chart-svg line.matrix-connector {
        pointer-events: none;
      }
    /* 圖表控制項與面板 */
 #matrixExtraPanels {
 display: block;
  width: 100%;
   box-sizing: border-box;
    margin-top: 8px;
 }

#matrixDiagonalControl {
display: inline-flex !important;
 align-items: center;
  gap: 8px;
  max-width: 100%;
   box-sizing: border-box;
}

/* 強制角色點有尺寸，避免只有空的 div 而看不見 */
#chartCanvas .character-dot {
display: block !important;
width: 10px !important;
height: 10px !important;
border: 2px solid #ffffff;
border-radius: 50%;
box-shadow: 0 0 0 1px #555555;
 box-sizing: border-box;
 transform: translate(-50%, -50%);
  pointer-events: auto;
}

/* 強制角色名稱可見 */
#chartCanvas .character-name-label {
display: block !important;
 max-width: 180px;
 padding: 2px 5px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--surface, #ffffff) 88%, transparent);
  color: var(--text, #222222);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  overflow: visible;
   pointer-events: auto;
    box-sizing: border-box;
    }

#chartCanvas .matrix-chart-svg {
 pointer-events: none;
 }

#chartCanvas .character-dot.matrix-dot-avatar {
width: 22px !important;
height: 22px !important;
background-size: cover;
background-position: center;
cursor: pointer;
}

#chartCanvas .character-dot.matrix-dot-initial {
width: 15px !important;
height: 15px !important;
display: flex !important;
align-items: center;
justify-content: center;
color: #ffffff;
font-size: 9px;
font-weight: 700;
line-height: 1;
cursor: pointer;
user-select: none;
}

#chartCanvas .character-dot.matrix-search-hit {
box-shadow: 0 0 0 3px #ffffff, 0 0 0 6px #f59e0b !important;
z-index: 8 !important;
}

#chartCanvas .matrix-search-dim {
opacity: 0.18;
}

.matrix-unplaced-chip {
display: inline-flex;
align-items: center;
gap: 7px;
padding: 6px 12px 6px 7px;
border: 1px dashed var(--border, #adb5bd);
border-radius: 999px;
background: var(--surface-2, #f8f9fa);
color: var(--text, #212529);
cursor: grab;
font-size: 13px;
user-select: none;
touch-action: none;
}

.matrix-unplaced-chip:active { cursor: grabbing; }

.matrix-unplaced-chip .matrix-chip-dot {
width: 22px;
height: 22px;
border-radius: 50%;
background-size: cover;
background-position: center;
color: #ffffff;
font-size: 11px;
font-weight: 700;
display: flex;
align-items: center;
justify-content: center;
flex: none;
}

.matrix-unplaced-chip .matrix-chip-missing {
color: var(--muted, #868e96);
font-size: 11px;
}

.matrix-info-card {
position: absolute;
z-index: 30;
width: 220px;
max-width: 85%;
background: var(--surface, #ffffff);
color: var(--text, #212529);
border: 1px solid var(--border, #dee2e6);
border-radius: 12px;
box-shadow: 0 8px 28px rgba(0,0,0,0.18);
padding: 12px;
font-size: 13px;
}

.matrix-info-card .matrix-info-head {
display: flex;
align-items: center;
gap: 9px;
margin-bottom: 8px;
}

.matrix-info-card .matrix-info-avatar {
width: 40px;
height: 40px;
border-radius: 50%;
background-size: cover;
background-position: center;
color: #ffffff;
font-weight: 700;
display: flex;
align-items: center;
justify-content: center;
flex: none;
}

.matrix-info-card .matrix-info-name {
font-weight: 700;
font-size: 15px;
overflow-wrap: anywhere;
}

.matrix-info-card .matrix-info-tags {
color: var(--muted, #666666);
font-size: 12px;
overflow-wrap: anywhere;
}

.matrix-info-card .matrix-info-row {
display: flex;
justify-content: space-between;
gap: 8px;
padding: 3px 0;
border-top: 1px solid var(--border, #f1f3f5);
}

.matrix-info-card .matrix-info-actions {
display: flex;
gap: 8px;
margin-top: 10px;
}

.matrix-info-card .matrix-info-actions a,
.matrix-info-card .matrix-info-actions button {
flex: 1;
text-align: center;
padding: 7px 0;
border-radius: 8px;
border: 1px solid var(--border, #ccc);
background: var(--surface, #ffffff);
color: var(--text, #212529);
text-decoration: none;
font-size: 13px;
cursor: pointer;
}

.matrix-info-card .matrix-info-actions a {
background: var(--text, #212529);
border-color: var(--text, #212529);
color: var(--bg, #ffffff);
}
    `;

    document.head.appendChild(style);
}



/* ============================================================
   表格捲動容器
   ============================================================ */

function ensureMatrixTableScrollWrapper() {
    const head = document.getElementById("matrixTableHead");
    const body = document.getElementById("matrixTableBody");

    if (!head || !body) return;

    const table = head.closest("table") || body.closest("table");

    if (
        !table ||
        table.parentElement?.classList.contains("matrix-table-scroll-wrapper")
    ) {
        return;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "matrix-table-scroll-wrapper";

    table.parentNode.insertBefore(wrapper, table);
    wrapper.appendChild(table);
}


/* ============================================================
   頁面初始化
   ============================================================ */


function renderMatrixView() {
    if (!Array.isArray(matrixAxes) || matrixAxes.length < 2) {
        matrixAxes = loadMatrixAxes();
    }

    // 重新取得最新角色資料，避免使用頁面載入時的舊資料。
    const latestCharacters = getCharacters();
    if (Array.isArray(latestCharacters)) {
        characters = latestCharacters;
    }

    injectMatrixStyles();
    ensureMatrixTableScrollWrapper();
    ensureCurrentAxes();

    renderMatrixAxisSelects();
    renderMatrixAxisManagement();
    renderCommonAxes();
    renderMatrixFolderFilter();
    renderMatrixTable();

    // 先建立面板，再放置對角線控制項。
    renderMatrixDiagonalControl();
    renderMatrixTagFilter();

    renderMatrixViews();
    renderMatrixCompareOptions();
    renderMatrixQuadrantInputs();
    applyMatrixZoom();
    updateMatrixOverlayButton();
    updateMatrixUndoButton();

    // 最後繪製圖表，讓角色點和名稱使用最新資料。
    drawMatrixChart();
}


function ensureCurrentAxes() {
    const visible = getVisibleMatrixAxes();
    const usable = visible.length >= 2 ? visible : matrixAxes;

    if (!usable.some(axis => String(axis.id) === String(currentXAxisId))) {
        currentXAxisId = usable[0]?.id || "";
    }

    if (!usable.some(axis => String(axis.id) === String(currentYAxisId))) {
        currentYAxisId =
            usable.find(axis => String(axis.id) !== String(currentXAxisId))?.id ||
            usable[0]?.id ||
            "";
    }

    if (
        String(currentXAxisId) === String(currentYAxisId) &&
        usable.length > 1
    ) {
        currentYAxisId =
            usable.find(axis => String(axis.id) !== String(currentXAxisId))?.id ||
            currentYAxisId;
    }
}


/* ============================================================
   X / Y 軸選擇器
   ============================================================ */

function renderMatrixAxisSelects() {
    const xSelect = document.getElementById("matrixXAxisSelect");
    const ySelect = document.getElementById("matrixYAxisSelect");

    if (!xSelect || !ySelect) return;

    const visible = getVisibleMatrixAxes();
    const axesForSelect = visible.length >= 2 ? visible : matrixAxes;

    [xSelect, ySelect].forEach(select => {
        select.innerHTML = "";

        axesForSelect.forEach(axis => {
            const option = document.createElement("option");
            option.value = axis.id;
            option.textContent =
                `${axis.leftTop} / ${axis.rightBottom}` +
                `${axis.matrixHidden ? "（隱藏中）" : ""}`;

            select.appendChild(option);
        });
    });

    xSelect.value = currentXAxisId;
    ySelect.value = currentYAxisId;
}

/* ============================================================
   切換 X / Y 軸
   ============================================================ */

function changeMatrixAxis(type, id) {
    if (!matrixAxes.some(axis => String(axis.id) === String(id))) return;

    if (type === "x") currentXAxisId = id;
    if (type === "y") currentYAxisId = id;

    ensureCurrentAxes();
    renderMatrixAxisSelects();
    drawMatrixChart();
    renderMatrixTable();
}


/* ============================================================
   對角線選擇
   ============================================================ */


function renderMatrixDiagonalControl() {
    const canvas = document.getElementById("chartCanvas");
    if (!canvas || !canvas.parentElement) return;

    let control = document.getElementById("matrixDiagonalControl");

    if (!control) {
        control = document.createElement("label");
        control.id = "matrixDiagonalControl";
        control.style.cssText = `
            display: inline-flex;
            position: relative;
            align-items: center;
            gap: 8px;
            margin: 10px 0;
            z-index: 5;
        `;

        const text = document.createElement("span");
        text.textContent = "對角線：";

        const select = document.createElement("select");
        select.id = "matrixDiagonalSelect";

        [
            ["none", "不顯示"],
            ["down", "左上到右下"],
            ["up", "右上到左下"]
        ].forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            select.appendChild(option);
        });

        select.addEventListener("change", () => {
            matrixShowDiagonal = select.value;
            saveMatrixDiagonalSetting();
            drawMatrixChart();
        });

        control.append(text, select);
    }

    /*
     * 控制項放在圖上方的控制列（matrix-top-bar），
     * 讓「角色座標數值微調」成為圖正下方第一個區塊。
     */
    const topBar = document.querySelector(".matrix-top-bar");

    if (topBar) {
        topBar.appendChild(control);
    } else {
        const chartArea = canvas.closest(".chart-area");
        if (chartArea) {
            chartArea.insertAdjacentElement("afterend", control);
        } else {
            canvas.insertAdjacentElement("afterend", control);
        }
    }

    const select = control.querySelector("select");
    if (select) select.value = matrixShowDiagonal;
}


/* ============================================================
   標籤篩選
   多選時符合任一標籤即可顯示
   ============================================================ */

function renderMatrixTagFilter() {
    const container = document.getElementById("matrixTagFilterList");
    if (!container) return;

    const tags = [
        ...new Set(
            characters
                .flatMap(char => Array.isArray(char.tags) ? char.tags : [])
                .map(tag => removeMatrixEmoji(tag).trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    matrixSelectedTags = matrixSelectedTags.filter(tag => tags.includes(tag));
    saveMatrixSelectedTags();

    container.innerHTML = "";

    const modeLabel = document.createElement("label");
    modeLabel.className = "matrix-tag-match-mode";

    const modeText = document.createElement("span");
    modeText.textContent = "多標籤條件：";

    const modeSelect = document.createElement("select");
    modeSelect.innerHTML = `
        <option value="any">符合任一標籤</option>
        <option value="all">符合全部標籤</option>
    `;
    modeSelect.value = matrixTagMatchMode;

    modeSelect.addEventListener("change", () => {
        matrixTagMatchMode = modeSelect.value;
        localStorage.setItem(
            MATRIX_TAG_MATCH_MODE_KEY,
            matrixTagMatchMode
        );
        drawMatrixChart();
        renderMatrixTable();
    });

    modeLabel.append(modeText, modeSelect);
    container.appendChild(modeLabel);

    if (!tags.length) {
        const empty = document.createElement("span");
        empty.textContent = "目前沒有標籤";
        container.appendChild(empty);
        return;
    }

    tags.forEach(tag => {
        const label = document.createElement("label");
        label.className = "matrix-tag-chip";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = matrixSelectedTags.includes(tag);

        checkbox.addEventListener("change", () => {
            if (checkbox.checked) {
                if (!matrixSelectedTags.includes(tag)) {
                    matrixSelectedTags.push(tag);
                }
            } else {
                matrixSelectedTags = matrixSelectedTags.filter(
                    item => item !== tag
                );
            }

            saveMatrixSelectedTags();
            drawMatrixChart();
            renderMatrixTable();
        });

        const span = document.createElement("span");
        span.textContent = `#${tag}`;

        label.append(checkbox, span);
        container.appendChild(label);
    });

    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "matrix-admin-btn";
    clear.textContent = "清除篩選";

    clear.addEventListener("click", () => {
        matrixSelectedTags = [];
        saveMatrixSelectedTags();
        renderMatrixTagFilter();
        drawMatrixChart();
        renderMatrixTable();
    });

    container.appendChild(clear);
}


/* ============================================================
   繪製座標圖
   ============================================================ */

function drawMatrixChart() {
    const canvas = document.getElementById("chartCanvas");
    if (!canvas) return;

    canvas.querySelectorAll(
        ".character-dot, .character-name-label, .matrix-chart-svg"
    ).forEach(element => element.remove());

    const xAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentXAxisId)
    );

    const yAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentYAxisId)
    );

    if (!xAxis || !yAxis) return;

    const labels = {
        leftLabel: xAxis.leftTop,
        rightLabel: xAxis.rightBottom,
        topLabel: yAxis.leftTop,
        bottomLabel: yAxis.rightBottom
    };

    Object.entries(labels).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    });

    const svg = createMatrixSvgElement("svg", {
        width: "100%",
        height: "100%",
        viewBox: "0 0 100 100",
        preserveAspectRatio: "none"
    });

    svg.classList.add("matrix-chart-svg");

    Object.assign(svg.style, {
        position: "absolute",
        inset: "0",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        overflow: "visible",
        zIndex: "2"
    });

    canvas.appendChild(svg);

    if (matrixShowDiagonal === "down" || matrixShowDiagonal === "up") {
        const line = matrixShowDiagonal === "down"
            ? { x1: 0, y1: 0, x2: 100, y2: 100 }
            : { x1: 100, y1: 0, x2: 0, y2: 100 };

        svg.appendChild(createMatrixSvgElement("line", {
            ...line,
            stroke: "#e8a0a0",
            "stroke-width": 0.35,
            "stroke-dasharray": "2 1.5"
        }));
    }

    const shown = getVisibleMatrixCharacters();

    // 目前兩條軸只要有一條還沒設定座標，就先放待放置區，
    // 不再全部疊在圖的正中心。
    const placed = shown.filter(char =>
        getMatrixValue(char, xAxis.id) !== null &&
        getMatrixValue(char, yAxis.id) !== null
    );
    const unplaced = shown.filter(char => !placed.includes(char));

    const groups = new Map();

    placed.forEach(char => {
        const x = getMatrixDisplayValue(char, xAxis.id);
        const y = getMatrixDisplayValue(char, yAxis.id);
        const key = `${x},${y}`;

        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(char);
    });

    const rendered = [];

    // 顯示去重疊：點太擠時只把畫面位置微微推開，資料座標不變。
    const displayPositions = new Map();
    {
        const W = Math.max(canvas.clientWidth, 1);
        const H = Math.max(canvas.clientHeight, 1);
        const pts = placed.map(char => {
            const ox = (100 - getMatrixValue(char, xAxis.id)) / 100 * W;
            const oy = (100 - getMatrixValue(char, yAxis.id)) / 100 * H;
            return { char, ox, oy, x: ox, y: oy };
        });
        const MIN_DIST = 34;
        const MAX_SHIFT = 30;
        for (let iter = 0; iter < 80; iter++) {
            let moved = false;
            for (let i = 0; i < pts.length; i++) {
                for (let j = i + 1; j < pts.length; j++) {
                    let dx = pts[j].x - pts[i].x;
                    let dy = pts[j].y - pts[i].y;
                    let dist = Math.hypot(dx, dy);
                    if (dist >= MIN_DIST) continue;
                    if (dist < 0.01) { dx = (j - i) * 0.7; dy = 0.7; dist = Math.hypot(dx, dy); }
                    const push = (MIN_DIST - dist) / 2;
                    const ux = dx / dist, uy = dy / dist;
                    pts[i].x -= ux * push; pts[i].y -= uy * push;
                    pts[j].x += ux * push; pts[j].y += uy * push;
                    moved = true;
                }
            }
            pts.forEach(p => {
                // 拉回原位一點，避免整群漂移；位移上限 30px。
                p.x += (p.ox - p.x) * 0.06;
                p.y += (p.oy - p.y) * 0.06;
                const sx = p.x - p.ox, sy = p.y - p.oy;
                const shift = Math.hypot(sx, sy);
                if (shift > MAX_SHIFT) {
                    p.x = p.ox + sx / shift * MAX_SHIFT;
                    p.y = p.oy + sy / shift * MAX_SHIFT;
                }
                p.x = Math.max(10, Math.min(W - 10, p.x));
                p.y = Math.max(10, Math.min(H - 10, p.y));
            });
            if (!moved) break;
        }
        pts.forEach(p => displayPositions.set(String(p.char.id), {
            left: p.x / W * 100,
            top: p.y / H * 100
        }));
    }

    placed.forEach(char => {
        if (!char.matrixValues || typeof char.matrixValues !== "object") {
            char.matrixValues = {};
        }

        const xValue = getMatrixValue(char, xAxis.id);
        const yValue = getMatrixValue(char, yAxis.id);

        const x = xValue === null ? 50 : xValue;
        const y = yValue === null ? 50 : yValue;

        const display = displayPositions.get(String(char.id));
        const left = display ? display.left : 100 - x;
        const top = display ? display.top : 100 - y;
        const color = char.color || "#E57373";

        const dot = document.createElement("div");
        dot.className = "character-dot";
        dot.dataset.characterId = String(char.id);

        if (isMatrixDragEnabled) dot.classList.add("draggable");

        Object.assign(dot.style, {
            position: "absolute",
            left: `${left}%`,
            top: `${top}%`,
            backgroundColor: color,
            zIndex: "3",
            touchAction: "none"
        });

        dot.title =
            `${char.name || "未命名"} (X:${xValue ?? "未設定"}, Y:${yValue ?? "未設定"})`;

        // 有頭像就顯示頭像，沒有就顯示名字第一個字，取代原本的小色點。
        if (char.avatar) {
            dot.classList.add("matrix-dot-avatar");
            dot.style.backgroundImage = `url("${char.avatar}")`;
        } else {
            dot.classList.add("matrix-dot-initial");
            dot.textContent =
                (normalizeMatrixCharacterName(char.name) || "？").slice(0, 1);
        }

        applyMatrixSearchState(dot, char);
        dot.addEventListener("click", event => {
            event.stopPropagation();
            if (Date.now() - matrixLastDragMovedAt < 300) return;
            showMatrixInfoCard(char, xAxis, yAxis, left, top);
        });

        canvas.appendChild(dot);

        const group = groups.get(`${x},${y}`) || [];
        const index = group.indexOf(char);

        const offsets = [
            [0, 4],
            [-14, 4],
            [14, 4],
            [-16, 14],
            [16, 14],
            [0, 18],
            [-22, 18],
            [22, 18],
            [0, 26]
        ];

        const offset = group.length > 1
            ? offsets[index % offsets.length]
            : [0, 4];

        const saved = getMatrixLabelPosition(char);

        const labelX = saved
            ? saved.x
            : Math.max(
                0,
                Math.min(
                    100,
                    left + offset[0] * 100 / Math.max(canvas.clientWidth, 1)
                )
            );

        const labelY = saved
            ? saved.y
            : Math.max(
                0,
                Math.min(
                    100,
                    top + offset[1] * 100 / Math.max(canvas.clientHeight, 1)
                )
            );

        const label = document.createElement("div");
        label.className = "character-name-label";
        label.dataset.characterId = String(char.id);
        label.textContent = normalizeMatrixCharacterName(char.name) || "未命名";

        Object.assign(label.style, {
            position: "absolute",
            left: `${labelX}%`,
            top: `${labelY}%`,
            transform: "translate(-50%, 0)",
            zIndex: "4",
            cursor: isMatrixDragEnabled ? "grab" : "default",
            touchAction: "none",
            userSelect: "none",
            pointerEvents: "auto"
        });

        applyMatrixSearchState(label, char, true);
        label.addEventListener("click", event => {
            event.stopPropagation();
            if (Date.now() - matrixLastDragMovedAt < 300) return;
            if (isMatrixDragEnabled) return;
            showMatrixInfoCard(char, xAxis, yAxis, left, top);
        });

        canvas.appendChild(label);

        if (isMatrixDragEnabled) {
            makeDraggable(dot, char, xAxis.id, yAxis.id, canvas);
        }

        // 不論拖移模式是否開啟，都綁定名稱的雙擊事件
        makeMatrixLabelDraggable(label, char, canvas);

        rendered.push({
            char,
            pointX: left,
            pointY: top,
            labelX,
            labelY,
            color,
            groupSize: group.length,
            labelElement: label,
            hasManualLabel: Boolean(saved)
        });
    });

    rendered.forEach(item => {
        const key = getMatrixLabelPositionKey(item.char);
        const hasManualPosition = Boolean(getMatrixLabelPosition(item.char));

        if (!hasManualPosition && item.groupSize <= 1) return;

        const line = createMatrixSvgElement("line", {
            x1: item.pointX,
            y1: item.pointY,
            x2: item.labelX,
            y2: item.labelY,
            stroke: item.color,
            "stroke-width": 0.3,
            "data-label-key": key
        });

        line.classList.add("matrix-connector");
        svg.appendChild(line);
    });

    renderMatrixQuadrantLabels(xAxis, yAxis);
    if (matrixRelationOverlay) {
        drawMatrixRelationOverlay(svg, placed, xAxis, yAxis);
    }
    drawMatrixCompareLine(svg, placed, xAxis, yAxis);

    avoidMatrixLabelOverlap(rendered, canvas);
    renderMatrixUnplacedTray(unplaced, xAxis, yAxis);
}


/* ============================================================
   拖移角色座標點
   同步移動名稱，維持名稱與圓點的相對距離
   ============================================================ */

function makeDraggable(element, char, xAxisId, yAxisId, container) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let labelStartX = null;
    let labelStartY = null;
    let labelElement = null;

    element.onpointerdown = event => {
        if (!isMatrixDragEnabled) return;

        pushMatrixUndo(char, [xAxisId, yAxisId]);
        dragging = true;

        startX = parseFloat(element.style.left) ||
            100 - (getMatrixValue(char, xAxisId) ?? 50);
        startY = parseFloat(element.style.top) ||
            100 - (getMatrixValue(char, yAxisId) ?? 50);

        labelElement = container.querySelector(
            `.character-name-label[data-character-id="${CSS.escape(String(char.id))}"]`
        );

        if (labelElement) {
            labelStartX = parseFloat(labelElement.style.left);
            labelStartY = parseFloat(labelElement.style.top);
        }

        element.setPointerCapture(event.pointerId);
        event.stopPropagation();
        event.preventDefault();
    };

    element.onpointermove = event => {
        if (!dragging) return;

        const rect = container.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const newX = Math.max(
            0,
            Math.min(100, (event.clientX - rect.left) / rect.width * 100)
        );

        const newY = Math.max(
            0,
            Math.min(100, (event.clientY - rect.top) / rect.height * 100)
        );

        if (!char.matrixValues || typeof char.matrixValues !== "object") {
            char.matrixValues = {};
        }

        char.matrixValues[xAxisId] = Math.round(100 - newX);
        char.matrixValues[yAxisId] = Math.round(100 - newY);
        matrixLastDragMovedAt = Date.now();

        element.style.left = `${newX}%`;
        element.style.top = `${newY}%`;

        if (labelElement) {
            const labelX = Math.max(
                0,
                Math.min(100, labelStartX + (newX - startX))
            );

            const labelY = Math.max(
                0,
                Math.min(100, labelStartY + (newY - startY))
            );

            labelElement.style.left = `${labelX}%`;
            labelElement.style.top = `${labelY}%`;

            matrixLabelPositions[getMatrixLabelPositionKey(char)] = {
                x: labelX,
                y: labelY
            };

            const line = container.querySelector(
                `.matrix-chart-svg line[data-label-key="${CSS.escape(getMatrixLabelPositionKey(char))}"]`
            );

            if (line) {
                line.setAttribute("x1", newX);
                line.setAttribute("y1", newY);
                line.setAttribute("x2", labelX);
                line.setAttribute("y2", labelY);
            }
        }
    };

    const finish = event => {
        if (!dragging) return;

        dragging = false;

        try {
            element.releasePointerCapture(event.pointerId);
        } catch (_) { }

        saveCharacters(characters);
        saveMatrixLabelPositions();
        drawMatrixChart();
        renderMatrixTable();
    };

    element.onpointerup = finish;
    element.onpointercancel = finish;
}


/* ============================================================
   拖移名稱；雙擊名稱恢復預設位置
   ============================================================ */

function makeMatrixLabelDraggable(label, char, container) {
    let dragging = false;

    label.onpointerdown = event => {
        if (!isMatrixDragEnabled) return;

        dragging = true;
        label.setPointerCapture(event.pointerId);
        label.style.cursor = "grabbing";

        event.stopPropagation();
        event.preventDefault();
    };

    label.onpointermove = event => {
        if (!dragging) return;

        const rect = container.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const x = Math.max(
            0,
            Math.min(100, (event.clientX - rect.left) / rect.width * 100)
        );

        const y = Math.max(
            0,
            Math.min(100, (event.clientY - rect.top) / rect.height * 100)
        );

        label.style.left = `${x}%`;
        label.style.top = `${y}%`;

        matrixLabelPositions[getMatrixLabelPositionKey(char)] = { x, y };

        const line = container.querySelector(
            `.matrix-chart-svg line[data-label-key="${CSS.escape(getMatrixLabelPositionKey(char))}"]`
        );

        if (line) {
            line.setAttribute("x2", x);
            line.setAttribute("y2", y);
        }
    };

    const finish = event => {
        if (!dragging) return;

        dragging = false;
        label.style.cursor = "grab";

        try {
            label.releasePointerCapture(event.pointerId);
        } catch (_) { }

        saveMatrixLabelPositions();
        drawMatrixChart();
    };

    label.onpointerup = finish;
    label.onpointercancel = finish;

    label.ondblclick = event => {
        event.preventDefault();
        event.stopPropagation();

        delete matrixLabelPositions[getMatrixLabelPositionKey(char)];

        saveMatrixLabelPositions();
        drawMatrixChart();
    };
}



function getAllMatrixTags() {
    return [
        ...new Set(
            characters
                .flatMap(char => Array.isArray(char.tags) ? char.tags : [])
                .map(tag => removeMatrixEmoji(tag).trim().replace(/^#+/, ""))
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));
}

function renderMatrixCharacterTags(char, container) {
    container.innerHTML = "";
    container.classList.add("matrix-tags-column");

    const selectedTags = [
        ...new Set(
            (Array.isArray(char.tags) ? char.tags : [])
                .map(tag => removeMatrixEmoji(tag).trim().replace(/^#+/, ""))
                .filter(Boolean)
        )
    ];

    const chips = document.createElement("div");
    chips.className = "matrix-selected-tags";

    function saveTags(nextTags) {
        char.tags = [...new Set(
            nextTags
                .map(tag => removeMatrixEmoji(tag).trim().replace(/^#+/, ""))
                .filter(Boolean)
        )];

        saveCharacters(characters);
        renderMatrixView();
    }

    selectedTags.forEach(tag => {
        const chip = document.createElement("span");
        chip.className = "matrix-edit-tag-chip";

        const text = document.createElement("span");
        text.textContent = `#${tag}`;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "matrix-remove-tag";
        remove.textContent = "×";
        remove.title = `移除標籤 ${tag}`;

        remove.addEventListener("click", () => {
            saveTags(selectedTags.filter(item => item !== tag));
        });

        chip.append(text, remove);
        chips.appendChild(chip);
    });

    const picker = document.createElement("div");
    picker.className = "matrix-tag-picker";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "matrix-tag-search";
    input.placeholder = "搜尋或新增標籤…";
    input.autocomplete = "off";

    const dropdown = document.createElement("div");
    dropdown.className = "matrix-tag-dropdown";
    dropdown.hidden = true;

    function renderOptions() {
        dropdown.innerHTML = "";

        const query = removeMatrixEmoji(input.value)
            .trim()
            .replace(/^#+/, "");

        const allTags = getAllMatrixTags();
        const matches = allTags.filter(tag =>
            !selectedTags.includes(tag) &&
            tag.toLocaleLowerCase().includes(query.toLocaleLowerCase())
        );

        matches.forEach(tag => {
            const option = document.createElement("button");
            option.type = "button";
            option.className = "matrix-tag-option";
            option.textContent = `＋ #${tag}`;

            option.addEventListener("mousedown", event => {
                event.preventDefault();
            });

            option.addEventListener("click", () => {
                saveTags([...selectedTags, tag]);
            });

            dropdown.appendChild(option);
        });

        const exactMatch = allTags.some(
            tag => tag.toLocaleLowerCase() === query.toLocaleLowerCase()
        );

        if (query && !exactMatch && !selectedTags.includes(query)) {
            const create = document.createElement("button");
            create.type = "button";
            create.className = "matrix-tag-option matrix-tag-create";
            create.textContent = `＋ 新增「${query}」`;

            create.addEventListener("mousedown", event => {
                event.preventDefault();
            });

            create.addEventListener("click", () => {
                saveTags([...selectedTags, query]);
            });

            dropdown.appendChild(create);
        }

        if (!dropdown.childElementCount) {
            const empty = document.createElement("div");
            empty.className = "matrix-tag-empty";
            empty.textContent = "沒有符合的標籤";
            dropdown.appendChild(empty);
        }

        dropdown.hidden = false;
    }

    input.addEventListener("focus", renderOptions);
    input.addEventListener("click", renderOptions);
    input.addEventListener("input", renderOptions);

    input.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            dropdown.hidden = true;
        }

        if (event.key === "Enter") {
            event.preventDefault();

            const query = removeMatrixEmoji(input.value)
                .trim()
                .replace(/^#+/, "");

            if (!query) return;

            const existing = getAllMatrixTags().find(
                tag => tag.toLocaleLowerCase() === query.toLocaleLowerCase()
            );

            const tag = existing || query;

            if (!selectedTags.includes(tag)) {
                saveTags([...selectedTags, tag]);
            }
        }
    });

    input.addEventListener("blur", () => {
        setTimeout(() => {
            dropdown.hidden = true;
        }, 150);
    });

    picker.append(input, dropdown);
    container.append(chips, picker);
}
/* ============================================================
   數值表格
   ============================================================ */

function renderMatrixTable() {
    const head = document.getElementById("matrixTableHead");
    const body = document.getElementById("matrixTableBody");
    if (!head || !body) return;

    ensureMatrixTableScrollWrapper();
    document.querySelectorAll(
        '.matrix-color-popup[data-floating="true"]'
    ).forEach(popup => popup.remove());
    head.innerHTML = "";
    body.innerHTML = "";

    const axes = getVisibleMatrixAxes();

    const nameTh = document.createElement("th");
    nameTh.textContent = "角色／操作";
    nameTh.className = "matrix-character-column";
    head.appendChild(nameTh);

    axes.forEach(axis => {
        const th = document.createElement("th");
        th.textContent = `${axis.leftTop} / ${axis.rightBottom}`;
        head.appendChild(th);
    });

    const tagsTh = document.createElement("th");
    tagsTh.textContent = "標籤";
    tagsTh.className = "matrix-tags-column";
    head.appendChild(tagsTh);

    const colorPresets = [
        "#E57373", "#F06292", "#BA68C8", "#9575CD",
        "#7986CB", "#64B5F6", "#4FC3F7", "#4DB6AC",
        "#81C784", "#AED581", "#DCE775", "#FFD54F",
        "#FFB74D", "#A1887F", "#90A4AE", "#555555"
    ];

    getMatrixTableCharacters().forEach(char => {
        const tr = document.createElement("tr");

        if (isMatrixCharacterHidden(char)) {
            tr.classList.add("matrix-hidden-character");
        }

        // 角色名稱與操作
        const nameTd = document.createElement("td");
        nameTd.className = "matrix-character-column";

        const name = document.createElement("strong");
        name.className = "matrix-character-name";
        name.textContent =
            normalizeMatrixCharacterName(char.name) || "未命名";
        nameTd.appendChild(name);

        if (isMatrixCharacterHidden(char)) {
            const mark = document.createElement("span");
            mark.className = "matrix-hidden-mark";
            mark.textContent = "已隱藏";
            nameTd.appendChild(mark);
        }

        const controls = document.createElement("div");
        controls.className = "matrix-character-controls";

        // 顏色選單：平常只顯示目前顏色
        const colorWrap = document.createElement("div");
        colorWrap.className = "matrix-color-picker-wrap";

        const colorButton = document.createElement("button");
        colorButton.type = "button";
        colorButton.className = "matrix-current-color";
        colorButton.style.backgroundColor =
            /^#[0-9a-f]{6}$/i.test(char.color || "")
                ? char.color
                : "#E57373";
        colorButton.title = "更改角色顏色";
        colorButton.setAttribute("aria-label", "更改角色顏色");

        const popup = document.createElement("div");
        popup.className = "matrix-color-popup";
        popup.hidden = true;

        const presets = document.createElement("div");
        presets.className = "matrix-color-presets";

        colorPresets.forEach(preset => {
            const swatch = document.createElement("button");
            swatch.type = "button";
            swatch.className = "matrix-color-swatch";
            swatch.style.backgroundColor = preset;
            swatch.title = preset;
            swatch.setAttribute("aria-label", `選擇顏色 ${preset}`);

            swatch.addEventListener("click", () => {
                char.color = preset;
                saveCharacters(characters);
                drawMatrixChart();
                renderMatrixTable();
            });

            presets.appendChild(swatch);
        });

        const customLabel = document.createElement("label");
        customLabel.className = "matrix-custom-color-label";
        customLabel.textContent = "自訂顏色";

        const customColor = document.createElement("input");
        customColor.type = "color";
        customColor.className = "matrix-custom-color";
        customColor.value = colorButton.style.backgroundColor
            ? (/^#[0-9a-f]{6}$/i.test(char.color || "")
                ? char.color
                : "#E57373")
            : "#E57373";

        customColor.addEventListener("input", () => {
            char.color = customColor.value;
            colorButton.style.backgroundColor = char.color;
            saveCharacters(characters);

            const dot = document.querySelector(
                `.character-dot[data-character-id="${CSS.escape(String(char.id))}"]`
            );
            if (dot) dot.style.backgroundColor = char.color;
        });

        customLabel.appendChild(customColor);
        popup.append(presets, customLabel);

        colorButton.addEventListener("click", () => {
            if (popup.dataset.floating === "true" && popup.isConnected) {
                popup.remove();
                return;
            }

            document.querySelectorAll(
                '.matrix-color-popup[data-floating="true"]'
            ).forEach(item => item.remove());

            document.body.appendChild(popup);
            popup.dataset.floating = "true";
            popup.hidden = false;

            const rect = colorButton.getBoundingClientRect();
            const popupWidth = 150;
            const popupHeight = 110;

            popup.style.position = "fixed";
            popup.style.zIndex = "99999";
            popup.style.left = `${Math.max(
                4,
                Math.min(rect.left, window.innerWidth - popupWidth - 4)
            )}px`;

            popup.style.top = `${Math.max(
                4,
                Math.min(rect.bottom + 4, window.innerHeight - popupHeight - 4)
            )}px`;
        });

        colorWrap.append(colorButton, popup);
        controls.appendChild(colorWrap);

        // 隱藏／恢復：只影響座標圖
        const hide = document.createElement("button");
        hide.type = "button";
        hide.className = "matrix-admin-btn";
        hide.textContent = isMatrixCharacterHidden(char) ? "恢復" : "隱藏";

        hide.addEventListener("click", () => {
            const ids = loadMatrixHiddenCharacterIds();
            const id = String(char.id);

            if (isMatrixCharacterHidden(char)) {
                ids.delete(id);
                char.matrixHidden = false;
            } else {
                ids.add(id);
                char.matrixHidden = true;
            }

            saveMatrixHiddenCharacterIds(ids);
            saveCharacters(characters);

            drawMatrixChart();
            renderMatrixTable();
        });

        // 刪除角色
        const del = document.createElement("button");
        del.type = "button";
        del.className = "matrix-admin-btn matrix-admin-danger";
        del.textContent = "刪除";

        del.addEventListener("click", () => {
            if (!confirm(`確定要永久刪除「${char.name || "未命名"}」嗎？`)) {
                return;
            }

            characters = characters.filter(
                item => String(item.id) !== String(char.id)
            );

            Object.keys(matrixLabelPositions).forEach(key => {
                if (key.split("::")[0] === String(char.id)) {
                    delete matrixLabelPositions[key];
                }
            });

            saveCharacters(characters);
            saveMatrixLabelPositions();
            renderMatrixView();
        });

        controls.append(hide, del);
        nameTd.appendChild(controls);
        tr.appendChild(nameTd);

        // 各座標軸數值
        axes.forEach(axis => {
            const td = document.createElement("td");
            const input = document.createElement("input");

            input.type = "number";
            input.min = "0";
            input.max = "100";
            input.placeholder = "未設定";

            const value = getMatrixValue(char, axis.id);
            input.value = value === null ? "" : value;

            input.addEventListener("change", event => {
                pushMatrixUndo(char, [axis.id]);
                const raw = event.target.value.trim();

                if (!char.matrixValues ||
                    typeof char.matrixValues !== "object") {
                    char.matrixValues = {};
                }

                if (raw === "") {
                    delete char.matrixValues[axis.id];
                } else {
                    const num = Number(raw);

                    if (!Number.isFinite(num)) {
                        event.target.value = "";
                        delete char.matrixValues[axis.id];
                    } else {
                        char.matrixValues[axis.id] = Math.max(
                            0,
                            Math.min(100, Math.round(num))
                        );
                    }
                }

                saveCharacters(characters);
                drawMatrixChart();
                renderMatrixTable();
            });

            td.appendChild(input);
            tr.appendChild(td);
        });

        // 最後一欄：膠囊式標籤編輯器
        const tagsTd = document.createElement("td");
        renderMatrixCharacterTags(char, tagsTd);
        tr.appendChild(tagsTd);

        body.appendChild(tr);
    });
}


/* ============================================================
   座標軸管理清單
   ============================================================ */



function renderMatrixAxisManagement() {
    const container = document.getElementById("matrixAxisList");
    if (!container) return;

    container.innerHTML = "";

    matrixAxes.forEach(axis => {
        const item = document.createElement("div");
        item.className = "matrix-axis-item";

        const nameEditor = document.createElement("div");
        nameEditor.className = "matrix-axis-name-editor";

        const name = document.createElement("span");
        name.className = "matrix-admin-name";
        name.textContent = `${axis.leftTop} ／ ${axis.rightBottom}`;

        const buttons = document.createElement("div");
        buttons.className = "matrix-axis-buttons";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn";
        editBtn.textContent = "編輯";

        const hideBtn = document.createElement("button");
        hideBtn.type = "button";
        hideBtn.className = "btn";
        hideBtn.textContent = axis.matrixHidden ? "恢復顯示" : "隱藏座標軸";

        hideBtn.addEventListener("click", () => {
            if (!axis.matrixHidden) {
                const visibleCount = getVisibleMatrixAxes().length;

                if (visibleCount <= 2) {
                    alert("至少需要保留兩個顯示中的座標軸。");
                    return;
                }
            }

            axis.matrixHidden = !axis.matrixHidden;
            saveMatrixAxes();
            renderMatrixView();
        });

        const reverseBtn = document.createElement("button");
        reverseBtn.type = "button";
        reverseBtn.className = "btn";
        reverseBtn.textContent = "反轉數值";
        reverseBtn.addEventListener("click", () => {
            reverseMatrixAxis(axis.id);
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn btn-danger";
        deleteBtn.textContent = "刪除";
        deleteBtn.addEventListener("click", () => {
            deleteMatrixAxis(axis.id);
        });

        editBtn.addEventListener("click", () => {
            nameEditor.innerHTML = "";

            const leftInput = document.createElement("input");
            leftInput.type = "text";
            leftInput.value = axis.leftTop;
            leftInput.placeholder = "左側／上方名稱";

            const separator = document.createElement("span");
            separator.textContent = "／";

            const rightInput = document.createElement("input");
            rightInput.type = "text";
            rightInput.value = axis.rightBottom;
            rightInput.placeholder = "右側／下方名稱";

            const saveBtn = document.createElement("button");
            saveBtn.type = "button";
            saveBtn.className = "btn";
            saveBtn.textContent = "儲存";

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "btn";
            cancelBtn.textContent = "取消";

            saveBtn.addEventListener("click", () => {
                const left = removeMatrixEmoji(leftInput.value).trim();
                const right = removeMatrixEmoji(rightInput.value).trim();

                if (!left || !right) {
                    alert("座標軸兩端的名稱都不能留空。");
                    return;
                }

                axis.leftTop = left;
                axis.rightBottom = right;

                saveMatrixAxes();
                renderMatrixView();
            });

            cancelBtn.addEventListener("click", () => {
                renderMatrixAxisManagement();
            });

            nameEditor.append(leftInput, separator, rightInput);
            buttons.innerHTML = "";
            buttons.append(saveBtn, cancelBtn);
        });

        nameEditor.appendChild(name);

        if (axis.matrixHidden) {
            const hiddenMark = document.createElement("span");
            hiddenMark.textContent = "（已隱藏）";
            hiddenMark.className = "matrix-hidden-mark";
            nameEditor.appendChild(hiddenMark);
        }

        buttons.append(editBtn, hideBtn, reverseBtn, deleteBtn);
        item.append(nameEditor, buttons);
        container.appendChild(item);
    });
}

function fixMatrixLayering() {
    const styleId = "matrixLayeringFix";

    let style = document.getElementById(styleId);

    if (!style) {
        style = document.createElement("style");
        style.id = styleId;
        document.head.appendChild(style);
    }

    style.textContent = `
        #matrixExtraPanels {
            position: relative !important;
            z-index: 20 !important;
            width: 100%;
        }

        #matrixDiagonalControl {
            position: relative !important;
            z-index: 20 !important;
            background: var(--surface, white);
            padding: 6px 0;
        }

        #chartCanvas {
            z-index: 1;
        }

        .matrix-table-scroll-wrapper {
            position: relative;
            isolation: isolate;
            max-height: 420px;
            overflow: auto;
        }

        .matrix-table-scroll-wrapper #matrixTableHead th {
            position: sticky !important;
            top: 0 !important;
            z-index: 10 !important;
            background: #f4f4f4 !important;
        }

        .matrix-table-scroll-wrapper th:first-child,
        .matrix-table-scroll-wrapper td:first-child {
            position: sticky;
            left: 0;
            z-index: 5;
        }

        .matrix-table-scroll-wrapper #matrixTableHead th:first-child {
            z-index: 12 !important;
        }
    `;
}

/* ============================================================
   搜尋高亮
   ============================================================ */

function setMatrixSearch(value) {
    matrixSearchQuery = String(value || "").trim().toLowerCase();
    drawMatrixChart();
}

function matrixCharacterMatchesSearch(char) {
    if (!matrixSearchQuery) return true;
    const haystack = [
        char.name || "",
        ...(Array.isArray(char.tags) ? char.tags : [])
    ].join(" ").toLowerCase();
    return haystack.includes(matrixSearchQuery);
}

function applyMatrixSearchState(element, char, isLabel = false) {
    if (!matrixSearchQuery) return;
    if (matrixCharacterMatchesSearch(char)) {
        if (!isLabel) element.classList.add("matrix-search-hit");
    } else {
        element.classList.add("matrix-search-dim");
    }
}


/* ============================================================
   待放置區：還沒有座標的角色先放這裡，可拖進圖或點一下放中心
   ============================================================ */

function placeMatrixCharacter(char, xAxis, yAxis, xValue, yValue) {
    pushMatrixUndo(char, [xAxis.id, yAxis.id]);
    if (!char.matrixValues || typeof char.matrixValues !== "object") {
        char.matrixValues = {};
    }
    if (xValue !== null) char.matrixValues[xAxis.id] = Math.round(xValue);
    if (yValue !== null) char.matrixValues[yAxis.id] = Math.round(yValue);
    saveCharacters(characters);
    drawMatrixChart();
    renderMatrixTable();
}

function renderMatrixUnplacedTray(unplaced, xAxis, yAxis) {
    const tray = document.getElementById("matrixUnplacedTray");
    const list = document.getElementById("matrixUnplacedList");
    if (!tray || !list) return;

    list.innerHTML = "";
    tray.style.display = unplaced.length ? "" : "none";
    if (!unplaced.length) return;

    unplaced.forEach(char => {
        const missing = [];
        if (getMatrixValue(char, xAxis.id) === null) {
            missing.push(`${xAxis.leftTop}/${xAxis.rightBottom}`);
        }
        if (getMatrixValue(char, yAxis.id) === null) {
            missing.push(`${yAxis.leftTop}/${yAxis.rightBottom}`);
        }

        const chip = document.createElement("div");
        chip.className = "matrix-unplaced-chip";
        if (matrixSearchQuery && !matrixCharacterMatchesSearch(char)) {
            chip.style.opacity = "0.35";
        }

        const dot = document.createElement("span");
        dot.className = "matrix-chip-dot";
        dot.style.backgroundColor = char.color || "#E57373";
        if (char.avatar) {
            dot.style.backgroundImage = `url("${char.avatar}")`;
        } else {
            dot.textContent =
                (normalizeMatrixCharacterName(char.name) || "？").slice(0, 1);
        }

        const name = document.createElement("span");
        name.textContent = normalizeMatrixCharacterName(char.name) || "未命名";

        const note = document.createElement("span");
        note.className = "matrix-chip-missing";
        note.textContent = `缺 ${missing.join("、")}`;

        chip.append(dot, name, note);
        list.appendChild(chip);

        let startX = 0;
        let startY = 0;
        let ghost = null;

        chip.onpointerdown = event => {
            startX = event.clientX;
            startY = event.clientY;
            chip.setPointerCapture(event.pointerId);
            event.preventDefault();
        };

        chip.onpointermove = event => {
            if (!event.buttons) return;
            if (Math.hypot(event.clientX - startX, event.clientY - startY) < 6) {
                return;
            }
            if (!ghost) {
                ghost = chip.cloneNode(true);
                Object.assign(ghost.style, {
                    position: "fixed",
                    zIndex: "999",
                    pointerEvents: "none",
                    opacity: "0.9",
                    transform: "translate(-50%, -50%)"
                });
                document.body.appendChild(ghost);
            }
            ghost.style.left = `${event.clientX}px`;
            ghost.style.top = `${event.clientY}px`;
        };

        chip.onpointerup = event => {
            const moved =
                Math.hypot(event.clientX - startX, event.clientY - startY);
            if (ghost) ghost.remove();
            ghost = null;

            if (moved < 6) {
                // 點一下：缺的那條軸先放正中心，已有數值的不動。
                placeMatrixCharacter(
                    char, xAxis, yAxis,
                    getMatrixValue(char, xAxis.id) === null ? 50 : null,
                    getMatrixValue(char, yAxis.id) === null ? 50 : null
                );
                return;
            }

            const canvas = document.getElementById("chartCanvas");
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            if (
                event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom
            ) {
                return;
            }
            const leftPct = (event.clientX - rect.left) / rect.width * 100;
            const topPct = (event.clientY - rect.top) / rect.height * 100;
            placeMatrixCharacter(
                char, xAxis, yAxis, 100 - leftPct, 100 - topPct
            );
        };

        chip.onpointercancel = () => {
            if (ghost) ghost.remove();
            ghost = null;
        };
    });
}


/* ============================================================
   名稱避讓：自動位置的名字互相重疊時，往下錯開
   ============================================================ */

function avoidMatrixLabelOverlap(rendered, canvas) {
    if (!canvas.clientHeight || !canvas.clientWidth) return;
    const items = rendered.filter(item => item.labelElement);
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;

    const rectOf = item => item.labelElement.getBoundingClientRect();
    const overlapArea = (a, b) => {
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return (ox > 0 && oy > 0) ? ox * oy : 0;
    };

    for (let pass = 0; pass < 10; pass++) {
        let movedAny = false;
        for (let i = 0; i < items.length; i++) {
            for (let j = i + 1; j < items.length; j++) {
                const a = rectOf(items[i]);
                const b = rectOf(items[j]);
                if (!overlapArea(a, b)) continue;

                // 手動擺過的名字不動，移動另一張；兩張都手動就不管。
                let target = null;
                if (!items[j].hasManualLabel) target = items[j];
                else if (!items[i].hasManualLabel) target = items[i];
                if (!target) continue;

                const rect = rectOf(target);
                const stepX = (rect.width / 2 + 4);
                const stepY = (rect.height + 3);
                // 四個方向都試，選跟所有名字總重疊最少、移動最短的。
                const candidates = [
                    [0, stepY], [0, -stepY], [stepX, 0], [-stepX, 0],
                    [stepX, stepY], [-stepX, stepY], [stepX, -stepY], [-stepX, -stepY]
                ];
                let best = null;
                candidates.forEach(([dx, dy]) => {
                    const nextX = Math.max(4, Math.min(96,
                        target.labelX + dx / W * 100));
                    const nextY = Math.max(0, Math.min(95,
                        target.labelY + dy / H * 100));
                    const movedPxX = (nextX - target.labelX) / 100 * W;
                    const movedPxY = (nextY - target.labelY) / 100 * H;
                    if (Math.abs(movedPxX) < 1 && Math.abs(movedPxY) < 1) return;
                    const shifted = {
                        left: rect.left + movedPxX, right: rect.right + movedPxX,
                        top: rect.top + movedPxY, bottom: rect.bottom + movedPxY
                    };
                    let score = Math.hypot(movedPxX, movedPxY) * 2;
                    items.forEach(other => {
                        if (other !== target) {
                            score += overlapArea(shifted, rectOf(other));
                        }
                    });
                    if (!best || score < best.score) {
                        best = { score, nextX, nextY };
                    }
                });
                if (!best) continue;
                target.labelX = best.nextX;
                target.labelY = best.nextY;
                target.labelElement.style.left = `${best.nextX}%`;
                target.labelElement.style.top = `${best.nextY}%`;
                movedAny = true;
            }
        }
        if (!movedAny) break;
    }
}


/* ============================================================
   點角色跳資訊小卡
   ============================================================ */

function closeMatrixInfoCard() {
    document.querySelectorAll(".matrix-info-card")
        .forEach(element => element.remove());
}

function describeMatrixAxisValue(axis, value) {
    if (value === null) return "未設定";
    const end = value >= 50 ? axis.leftTop : axis.rightBottom;
    const distance = Math.abs(value - 50);
    const strength =
        distance >= 35 ? "很偏" :
        distance >= 15 ? "偏" :
        distance >= 5 ? "微偏" : "接近中間";
    return strength === "接近中間"
        ? `${strength}（${value}）`
        : `${strength}${end}（${value}）`;
}

function showMatrixInfoCard(char, xAxis, yAxis, leftPct, topPct) {
    closeMatrixInfoCard();
    const canvas = document.getElementById("chartCanvas");
    const wrapper = canvas ? canvas.parentElement : null;
    if (!wrapper) return;

    const card = document.createElement("div");
    card.className = "matrix-info-card";

    const head = document.createElement("div");
    head.className = "matrix-info-head";

    const avatar = document.createElement("div");
    avatar.className = "matrix-info-avatar";
    avatar.style.backgroundColor = char.color || "#E57373";
    if (char.avatar) {
        avatar.style.backgroundImage = `url("${char.avatar}")`;
    } else {
        avatar.textContent =
            (normalizeMatrixCharacterName(char.name) || "？").slice(0, 1);
    }

    const titleBox = document.createElement("div");
    const name = document.createElement("div");
    name.className = "matrix-info-name";
    name.textContent = normalizeMatrixCharacterName(char.name) || "未命名";
    const tags = document.createElement("div");
    tags.className = "matrix-info-tags";
    tags.textContent = (Array.isArray(char.tags) && char.tags.length)
        ? char.tags.join("、")
        : "沒有標籤";
    titleBox.append(name, tags);
    head.append(avatar, titleBox);
    card.appendChild(head);

    [
        [`${xAxis.leftTop} / ${xAxis.rightBottom}`,
            describeMatrixAxisValue(xAxis, getMatrixValue(char, xAxis.id))],
        [`${yAxis.leftTop} / ${yAxis.rightBottom}`,
            describeMatrixAxisValue(yAxis, getMatrixValue(char, yAxis.id))]
    ].forEach(([label, value]) => {
        const row = document.createElement("div");
        row.className = "matrix-info-row";
        const left = document.createElement("span");
        left.textContent = label;
        const right = document.createElement("strong");
        right.textContent = value;
        row.append(left, right);
        card.appendChild(row);
    });

    const actions = document.createElement("div");
    actions.className = "matrix-info-actions";
    const detailLink = document.createElement("a");
    detailLink.href = `detail.html?id=${encodeURIComponent(char.id)}`;
    detailLink.textContent = "前往詳情";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "關閉";
    closeBtn.onclick = closeMatrixInfoCard;
    actions.append(detailLink, closeBtn);
    card.appendChild(actions);

    wrapper.appendChild(card);

    // 圖表在 wrapper 內左右上下各留 6%，把小卡放在點附近並夾在範圍內。
    const wrapperWidth = wrapper.clientWidth;
    const wrapperHeight = wrapper.clientHeight;
    const pointX = wrapperWidth * (0.06 + leftPct / 100 * 0.88);
    const pointY = wrapperHeight * (0.06 + topPct / 100 * 0.88);
    const cardWidth = card.offsetWidth;
    const cardHeight = card.offsetHeight;

    card.style.left =
        `${Math.max(4, Math.min(wrapperWidth - cardWidth - 4, pointX - cardWidth / 2))}px`;
    card.style.top = pointY + cardHeight + 24 <= wrapperHeight
        ? `${pointY + 18}px`
        : `${Math.max(4, pointY - cardHeight - 18)}px`;
}

document.addEventListener("click", event => {
    if (!event.target.closest(".matrix-info-card")) {
        closeMatrixInfoCard();
    }
});


/* ============================================================
   下載座標圖 PNG
   ============================================================ */

function loadMatrixAvatarImage(src) {
    return new Promise(resolve => {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
    });
}

async function downloadMatrixPng() {
    const xAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentXAxisId)
    );
    const yAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentYAxisId)
    );
    if (!xAxis || !yAxis) return;

    const placed = getVisibleMatrixCharacters().filter(char =>
        getMatrixValue(char, xAxis.id) !== null &&
        getMatrixValue(char, yAxis.id) !== null
    );

    const size = 1400;
    const margin = 160;
    const plot = size - margin * 2;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    // 四個象限淡淡分色，方便一眼讀圖。
    const tints = [
        "rgba(66,133,244,0.06)", "rgba(234,67,53,0.06)",
        "rgba(52,168,83,0.06)", "rgba(251,188,5,0.08)"
    ];
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([qx, qy], index) => {
        ctx.fillStyle = tints[index];
        ctx.fillRect(
            margin + qx * plot / 2, margin + qy * plot / 2,
            plot / 2, plot / 2
        );
    });

    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
        const p = margin + plot * i / 10;
        ctx.beginPath(); ctx.moveTo(p, margin); ctx.lineTo(p, margin + plot); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(margin, p); ctx.lineTo(margin + plot, p); ctx.stroke();
    }

    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin + plot / 2, margin);
    ctx.lineTo(margin + plot / 2, margin + plot);
    ctx.moveTo(margin, margin + plot / 2);
    ctx.lineTo(margin + plot, margin + plot / 2);
    ctx.stroke();

    if (matrixShowDiagonal === "down" || matrixShowDiagonal === "up") {
        ctx.strokeStyle = "#e8a0a0";
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        if (matrixShowDiagonal === "down") {
            ctx.moveTo(margin, margin);
            ctx.lineTo(margin + plot, margin + plot);
        } else {
            ctx.moveTo(margin + plot, margin);
            ctx.lineTo(margin, margin + plot);
        }
        ctx.stroke();
        ctx.setLineDash([]);
    }

    ctx.strokeStyle = "#343a40";
    ctx.lineWidth = 3;
    ctx.strokeRect(margin, margin, plot, plot);

    ctx.fillStyle = "#212529";
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(yAxis.leftTop, size / 2, margin / 2);
    ctx.fillText(yAxis.rightBottom, size / 2, size - margin / 2);

    ctx.save();
    ctx.translate(margin / 2, size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(xAxis.leftTop, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(size - margin / 2, size / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(xAxis.rightBottom, 0, 0);
    ctx.restore();

    const quadrantNames = getMatrixQuadrantNames(xAxis, yAxis);
    ctx.font = "bold 34px sans-serif";
    ctx.fillStyle = "rgba(90,80,65,0.75)";
    const qPad = 26;
    ctx.textAlign = "left";
    if (quadrantNames.tl) ctx.fillText(quadrantNames.tl, margin + qPad, margin + qPad + 14);
    if (quadrantNames.bl) ctx.fillText(quadrantNames.bl, margin + qPad, margin + plot - qPad - 14);
    ctx.textAlign = "right";
    if (quadrantNames.tr) ctx.fillText(quadrantNames.tr, margin + plot - qPad, margin + qPad + 14);
    if (quadrantNames.br) ctx.fillText(quadrantNames.br, margin + plot - qPad, margin + plot - qPad - 14);
    ctx.textAlign = "center";

    for (const char of placed) {
        const xValue = getMatrixValue(char, xAxis.id);
        const yValue = getMatrixValue(char, yAxis.id);
        const px = margin + (100 - xValue) / 100 * plot;
        const py = margin + (100 - yValue) / 100 * plot;
        const color = char.color || "#E57373";
        const name = normalizeMatrixCharacterName(char.name) || "未命名";
        const image = char.avatar
            ? await loadMatrixAvatarImage(char.avatar)
            : null;
        const radius = image ? 34 : 22;

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        if (image) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(px, py, radius, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(image, px - radius, py - radius, radius * 2, radius * 2);
            ctx.restore();
        } else {
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 26px sans-serif";
            ctx.fillText(name.slice(0, 1), px, py + 1);
        }

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.font = "30px sans-serif";
        const textWidth = ctx.measureText(name).width;
        const labelY = Math.min(size - margin + 40, py + radius + 30);
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.beginPath();
        ctx.roundRect(
            px - textWidth / 2 - 10, labelY - 22,
            textWidth + 20, 44, 8
        );
        ctx.fill();
        ctx.fillStyle = "#212529";
        ctx.fillText(name, px, labelY + 1);
    }

    const link = document.createElement("a");
    link.download =
        `座標圖-${xAxis.leftTop}${xAxis.rightBottom}x${yAxis.leftTop}${yAxis.rightBottom}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
}


/* ============================================================
   整站備份還原（還原前先預覽並確認）
   ============================================================ */

async function handleMatrixBackupImport(input) {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;

    let count = null;
    try {
        const parsed = JSON.parse(await file.text());
        if (Array.isArray(parsed.characters)) {
            count = parsed.characters.length;
        }
    } catch (_) {
        alert("⚠ 這個檔案讀不出來，請確認是 OC Hub 的 JSON 備份檔。");
        return;
    }

    const confirmed = confirm(
        `要用這份備份還原嗎？\n\n` +
        (count === null
            ? "備份內容無法確認角色數量。\n"
            : `備份裡有 ${count} 位角色。\n`) +
        "還原會覆蓋目前瀏覽器裡的全部資料（角色、座標、關係、雷達）。\n" +
        "如果目前資料還沒備份，建議先取消，先按「備份全部資料」存一份。"
    );
    if (!confirmed) return;

    importOCDataFile(file, () => location.reload());
}


/* ============================================================
   大改版：儲存檢視、象限命名、兩人比較、undo、關係線、縮放
   新設定都用新 localStorage key，不動既有資料。
   ============================================================ */

const MATRIX_VIEWS_KEY = "oc_matrix_views";
const MATRIX_QUADRANTS_KEY = "oc_matrix_quadrants";
const MATRIX_OVERLAY_KEY = "oc_matrix_relation_overlay";
const MATRIX_ZOOM_KEY = "oc_matrix_zoom";

let matrixRelationOverlay =
    localStorage.getItem(MATRIX_OVERLAY_KEY) === "1";
let matrixZoom =
    Math.min(2.5, Math.max(0.75,
        Number(localStorage.getItem(MATRIX_ZOOM_KEY)) || 1));
let matrixCompareIds = ["", ""];
let matrixUndoStack = [];


/* ---------- 儲存檢視（我的圖） ---------- */

function loadMatrixViews() {
    try {
        const views = JSON.parse(
            localStorage.getItem(MATRIX_VIEWS_KEY) || "[]"
        );
        return Array.isArray(views) ? views : [];
    } catch (_) {
        return [];
    }
}

function saveMatrixViews(views) {
    localStorage.setItem(MATRIX_VIEWS_KEY, JSON.stringify(views));
}

function renderMatrixViews(selectedId) {
    const select = document.getElementById("matrixViewSelect");
    if (!select) return;
    const current = selectedId !== undefined
        ? selectedId
        : select.value;
    select.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "（目前的圖，未儲存）";
    select.appendChild(placeholder);
    loadMatrixViews().forEach(view => {
        const option = document.createElement("option");
        option.value = view.id;
        option.textContent = view.name;
        select.appendChild(option);
    });
    select.value = current || "";
}

function saveCurrentMatrixView() {
    const name = prompt(
        "幫這張圖取個名字（例如：性格圖、戀愛傾向圖）："
    );
    if (!name || !name.trim()) return;
    const views = loadMatrixViews();
    const view = {
        id: makeId("view"),
        name: name.trim(),
        xAxisId: currentXAxisId,
        yAxisId: currentYAxisId,
        tags: [...matrixSelectedTags],
        tagMode: matrixTagMatchMode,
        diagonal: matrixShowDiagonal
    };
    views.push(view);
    saveMatrixViews(views);
    renderMatrixViews(view.id);
    showToast(`已儲存「${view.name}」`);
}

function applyMatrixView(viewId) {
    if (!viewId) return;
    const view = loadMatrixViews()
        .find(item => String(item.id) === String(viewId));
    if (!view) return;

    if (matrixAxes.some(axis => String(axis.id) === String(view.xAxisId))) {
        currentXAxisId = view.xAxisId;
    }
    if (matrixAxes.some(axis => String(axis.id) === String(view.yAxisId))) {
        currentYAxisId = view.yAxisId;
    }
    matrixSelectedTags = Array.isArray(view.tags) ? [...view.tags] : [];
    saveMatrixSelectedTags();
    matrixTagMatchMode = view.tagMode === "all" ? "all" : "any";
    localStorage.setItem(MATRIX_TAG_MATCH_MODE_KEY, matrixTagMatchMode);
    matrixShowDiagonal =
        ["up", "down", "none"].includes(view.diagonal)
            ? view.diagonal
            : "none";
    saveMatrixDiagonalSetting();

    renderMatrixView();
    renderMatrixViews(view.id);
    showToast(`已切換到「${view.name}」`);
}

function renameMatrixView() {
    const select = document.getElementById("matrixViewSelect");
    const viewId = select ? select.value : "";
    if (!viewId) {
        showToast("先選一張已儲存的圖再改名");
        return;
    }
    const views = loadMatrixViews();
    const view = views.find(item => String(item.id) === String(viewId));
    if (!view) return;
    const name = prompt("新的圖名：", view.name);
    if (!name || !name.trim()) return;
    view.name = name.trim();
    saveMatrixViews(views);
    renderMatrixViews(view.id);
    showToast("已改名");
}

function deleteMatrixView() {
    const select = document.getElementById("matrixViewSelect");
    const viewId = select ? select.value : "";
    if (!viewId) {
        showToast("先選一張已儲存的圖再刪除");
        return;
    }
    const views = loadMatrixViews();
    const view = views.find(item => String(item.id) === String(viewId));
    if (!view) return;
    if (!confirm(`確定要刪除「${view.name}」這張圖嗎？\n（只刪檢視設定，角色資料不受影響）`)) {
        return;
    }
    saveMatrixViews(
        views.filter(item => String(item.id) !== String(viewId))
    );
    renderMatrixViews("");
    showToast(`已刪除「${view.name}」`);
}


/* ---------- 象限命名 ---------- */

function getMatrixQuadrantKey(xAxis, yAxis) {
    return `${xAxis.id}::${yAxis.id}`;
}

function loadMatrixQuadrants() {
    try {
        const data = JSON.parse(
            localStorage.getItem(MATRIX_QUADRANTS_KEY) || "{}"
        );
        return data && typeof data === "object" ? data : {};
    } catch (_) {
        return {};
    }
}

function getMatrixQuadrantNames(xAxis, yAxis) {
    const all = loadMatrixQuadrants();
    const names = all[getMatrixQuadrantKey(xAxis, yAxis)] || {};
    return {
        tl: names.tl || "",
        tr: names.tr || "",
        bl: names.bl || "",
        br: names.br || ""
    };
}

function renderMatrixQuadrantLabels(xAxis, yAxis) {
    const names = getMatrixQuadrantNames(xAxis, yAxis);
    const map = {
        quadrantLabelTL: names.tl,
        quadrantLabelTR: names.tr,
        quadrantLabelBL: names.bl,
        quadrantLabelBR: names.br
    };
    Object.entries(map).forEach(([id, text]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = text;
    });
}

function renderMatrixQuadrantInputs() {
    const xAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentXAxisId)
    );
    const yAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentYAxisId)
    );
    if (!xAxis || !yAxis) return;
    const names = getMatrixQuadrantNames(xAxis, yAxis);
    // 畫面左 = X 軸 leftTop 端，上 = Y 軸 leftTop 端
    const hints = {
        quadrantHintTL: `左上（${xAxis.leftTop} × ${yAxis.leftTop}）`,
        quadrantHintTR: `右上（${xAxis.rightBottom} × ${yAxis.leftTop}）`,
        quadrantHintBL: `左下（${xAxis.leftTop} × ${yAxis.rightBottom}）`,
        quadrantHintBR: `右下（${xAxis.rightBottom} × ${yAxis.rightBottom}）`
    };
    Object.entries(hints).forEach(([id, text]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = text;
    });
    const inputs = {
        quadrantInputTL: names.tl,
        quadrantInputTR: names.tr,
        quadrantInputBL: names.bl,
        quadrantInputBR: names.br
    };
    Object.entries(inputs).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element && document.activeElement !== element) {
            element.value = value;
        }
    });
}

function saveMatrixQuadrantNames() {
    const xAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentXAxisId)
    );
    const yAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentYAxisId)
    );
    if (!xAxis || !yAxis) return;
    const read = id =>
        (document.getElementById(id)?.value || "").trim();
    const all = loadMatrixQuadrants();
    all[getMatrixQuadrantKey(xAxis, yAxis)] = {
        tl: read("quadrantInputTL"),
        tr: read("quadrantInputTR"),
        bl: read("quadrantInputBL"),
        br: read("quadrantInputBR")
    };
    localStorage.setItem(MATRIX_QUADRANTS_KEY, JSON.stringify(all));
    drawMatrixChart();
    showToast("象限名稱已儲存");
}


/* ---------- 兩人比較 ---------- */

function renderMatrixCompareOptions() {
    ["matrixCompareA", "matrixCompareB"].forEach((id, index) => {
        const select = document.getElementById(id);
        if (!select) return;
        const current = matrixCompareIds[index] || select.value;
        select.innerHTML = "";
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = index === 0 ? "選第一位" : "選第二位";
        select.appendChild(placeholder);
        appendCharacterOptionsGrouped(
            select,
            characters,
            char => normalizeMatrixCharacterName(char.name) || "未命名"
        );
        select.value = current || "";
        matrixCompareIds[index] = select.value;
    });
    renderMatrixCompareResult();
}

function updateMatrixCompare() {
    matrixCompareIds = [
        document.getElementById("matrixCompareA")?.value || "",
        document.getElementById("matrixCompareB")?.value || ""
    ];
    renderMatrixCompareResult();
    drawMatrixChart();
}

function getMatrixComparePair() {
    const [aId, bId] = matrixCompareIds;
    if (!aId || !bId || String(aId) === String(bId)) return null;
    const a = characters.find(char => String(char.id) === String(aId));
    const b = characters.find(char => String(char.id) === String(bId));
    return a && b ? [a, b] : null;
}

function computeMatrixCompare(a, b, xAxis, yAxis) {
    const ax = getMatrixValue(a, xAxis.id);
    const ay = getMatrixValue(a, yAxis.id);
    const bx = getMatrixValue(b, xAxis.id);
    const by = getMatrixValue(b, yAxis.id);
    const distance =
        ax === null || ay === null || bx === null || by === null
            ? null
            : Math.hypot(ax - bx, ay - by);
    const rows = matrixAxes.map(axis => {
        const va = getMatrixValue(a, axis.id);
        const vb = getMatrixValue(b, axis.id);
        return {
            axis,
            va,
            vb,
            diff: va === null || vb === null
                ? null
                : Math.abs(va - vb)
        };
    });
    return { distance, rows };
}

function renderMatrixCompareResult() {
    const box = document.getElementById("matrixCompareResult");
    if (!box) return;
    const pair = getMatrixComparePair();
    if (!pair) {
        box.textContent =
            "選兩位角色，就會顯示他們在這張圖上的距離與每條軸的差值，圖上也會連線標示。";
        return;
    }
    const [a, b] = pair;
    const xAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentXAxisId)
    );
    const yAxis = matrixAxes.find(
        axis => String(axis.id) === String(currentYAxisId)
    );
    if (!xAxis || !yAxis) return;
    const { distance, rows } = computeMatrixCompare(a, b, xAxis, yAxis);
    const nameA = normalizeMatrixCharacterName(a.name) || "未命名";
    const nameB = normalizeMatrixCharacterName(b.name) || "未命名";

    box.innerHTML = "";
    const summary = document.createElement("div");
    summary.innerHTML = distance === null
        ? `<strong>${escapeHtml(nameA)}</strong> 與 <strong>${escapeHtml(nameB)}</strong>：有人在目前兩條軸上還沒設定座標，先把他們放上圖才能算距離。`
        : `<strong>${escapeHtml(nameA)}</strong> 與 <strong>${escapeHtml(nameB)}</strong> 在這張圖上的距離是 <strong>${distance.toFixed(1)}</strong>（最遠約 141，越小代表在這兩條軸上越接近）。`;
    box.appendChild(summary);

    const table = document.createElement("table");
    const head = document.createElement("tr");
    [ "座標軸", nameA, nameB, "差值" ].forEach(text => {
        const th = document.createElement("th");
        th.textContent = text;
        head.appendChild(th);
    });
    table.appendChild(head);
    rows.forEach(({ axis, va, vb, diff }) => {
        const tr = document.createElement("tr");
        [
            `${axis.leftTop} / ${axis.rightBottom}`,
            va === null ? "未設定" : describeMatrixAxisValue(axis, va),
            vb === null ? "未設定" : describeMatrixAxisValue(axis, vb),
            diff === null ? "—" : String(diff)
        ].forEach(text => {
            const td = document.createElement("td");
            td.textContent = text;
            tr.appendChild(td);
        });
        table.appendChild(tr);
    });
    box.appendChild(table);
}

function drawMatrixCompareLine(svg, placed, xAxis, yAxis) {
    const pair = getMatrixComparePair();
    if (!pair) return;
    const [a, b] = pair;
    if (!placed.includes(a) || !placed.includes(b)) return;
    const { distance } = computeMatrixCompare(a, b, xAxis, yAxis);
    if (distance === null) return;

    const ax = 100 - getMatrixValue(a, xAxis.id);
    const ay = 100 - getMatrixValue(a, yAxis.id);
    const bx = 100 - getMatrixValue(b, xAxis.id);
    const by = 100 - getMatrixValue(b, yAxis.id);

    svg.appendChild(createMatrixSvgElement("line", {
        x1: ax, y1: ay, x2: bx, y2: by,
        stroke: "#e07856",
        "stroke-width": 0.55,
        "stroke-dasharray": "1.6 1.1"
    }));

    const text = createMatrixSvgElement("text", {
        x: (ax + bx) / 2,
        y: (ay + by) / 2 - 1.6,
        "text-anchor": "middle",
        "font-size": 3.4,
        "font-weight": "700",
        fill: "#c95f3d"
    });
    text.textContent = distance.toFixed(1);
    svg.appendChild(text);
}


/* ---------- 復原上一步移動 ---------- */

function pushMatrixUndo(char, axisIds) {
    const values = {};
    axisIds.forEach(axisId => {
        values[axisId] = getMatrixValue(char, axisId);
    });
    matrixUndoStack.push({ charId: String(char.id), values });
    if (matrixUndoStack.length > 50) matrixUndoStack.shift();
    updateMatrixUndoButton();
}

function updateMatrixUndoButton() {
    const button = document.getElementById("matrixUndoBtn");
    if (button) button.disabled = matrixUndoStack.length === 0;
}

function undoMatrixMove() {
    const last = matrixUndoStack.pop();
    updateMatrixUndoButton();
    if (!last) return;
    const char = characters.find(
        item => String(item.id) === last.charId
    );
    if (!char) return;
    if (!char.matrixValues || typeof char.matrixValues !== "object") {
        char.matrixValues = {};
    }
    Object.entries(last.values).forEach(([axisId, value]) => {
        if (value === null) {
            delete char.matrixValues[axisId];
        } else {
            char.matrixValues[axisId] = value;
        }
    });
    saveCharacters(characters);
    drawMatrixChart();
    renderMatrixTable();
    showToast("已復原上一步移動");
}


/* ---------- 關係線疊加 ---------- */

function loadMatrixRelations() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("oc_relations") || "[]"
        );
        return Array.isArray(saved) ? saved : [];
    } catch (_) {
        return [];
    }
}

function updateMatrixOverlayButton() {
    const button = document.getElementById("matrixOverlayBtn");
    if (!button) return;
    button.textContent = matrixRelationOverlay
        ? "🕸 關係線顯示中"
        : "🕸 疊加關係線";
    button.classList.toggle("btn-search", matrixRelationOverlay);
}

function toggleMatrixRelationOverlay() {
    matrixRelationOverlay = !matrixRelationOverlay;
    localStorage.setItem(
        MATRIX_OVERLAY_KEY,
        matrixRelationOverlay ? "1" : "0"
    );
    updateMatrixOverlayButton();
    drawMatrixChart();
    showToast(matrixRelationOverlay
        ? "已疊加關係線"
        : "已隱藏關係線");
}

function drawMatrixRelationOverlay(svg, placed, xAxis, yAxis) {
    const byId = new Map(
        placed.map(char => [String(char.id), char])
    );
    loadMatrixRelations().forEach(relation => {
        const from = byId.get(String(relation.from));
        const to = byId.get(String(relation.to));
        if (!from || !to) return;
        const x1 = 100 - getMatrixValue(from, xAxis.id);
        const y1 = 100 - getMatrixValue(from, yAxis.id);
        const x2 = 100 - getMatrixValue(to, xAxis.id);
        const y2 = 100 - getMatrixValue(to, yAxis.id);
        const color = relation.color || "#8a8378";

        svg.appendChild(createMatrixSvgElement("line", {
            x1, y1, x2, y2,
            stroke: color,
            "stroke-width": 0.4,
            opacity: 0.75
        }));

        if (relation.label) {
            const text = createMatrixSvgElement("text", {
                x: (x1 + x2) / 2,
                y: (y1 + y2) / 2 - 1,
                "text-anchor": "middle",
                "font-size": 2.9,
                fill: color
            });
            text.textContent = relation.label;
            svg.appendChild(text);
        }
    });
}


/* ---------- 縮放 ---------- */

function applyMatrixZoom() {
    const area = document.getElementById("matrixChartArea");
    const label = document.getElementById("matrixZoomLabel");
    if (area) {
        area.style.width =
            matrixZoom === 1
                ? ""
                : `min(${Math.round(720 * matrixZoom)}px, ${Math.round(matrixZoom * 100)}%)`;
        area.style.maxWidth = matrixZoom === 1 ? "" : "none";
    }
    if (label) {
        label.textContent = `${Math.round(matrixZoom * 100)}%`;
    }
}

function changeMatrixZoom(delta) {
    matrixZoom = Math.min(
        2.5,
        Math.max(0.75, Math.round((matrixZoom + delta) * 100) / 100)
    );
    localStorage.setItem(MATRIX_ZOOM_KEY, String(matrixZoom));
    applyMatrixZoom();
    drawMatrixChart();
}

function resetMatrixZoom() {
    matrixZoom = 1;
    localStorage.setItem(MATRIX_ZOOM_KEY, "1");
    applyMatrixZoom();
    drawMatrixChart();
}
