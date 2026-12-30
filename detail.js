// ============================================================
// 角色詳細頁
// ============================================================

let characters =
    getCharacters();


const urlParams =
    new URLSearchParams(
        window.location.search
    );


const charId =
    urlParams.get("id");


let currentEditingId =
    charId;


let isDetailEditMode =
    false;


// ============================================================
// 延遲儲存
// ============================================================

let characterSaveTimer =
    null;


const CHARACTER_SAVE_DELAY =
    400;


// ============================================================
// 排程儲存
// ============================================================

function scheduleCharacterSave() {

    clearTimeout(
        characterSaveTimer
    );


    characterSaveTimer =
        setTimeout(
            () => {

                characterSaveTimer =
                    null;


                saveCharacters(
                    characters
                );

            },
            CHARACTER_SAVE_DELAY
        );
}


// ============================================================
// 立即儲存
// ============================================================

function flushCharacterSave() {

    if (
        characterSaveTimer ===
        null
    ) {

        return;
    }


    clearTimeout(
        characterSaveTimer
    );


    characterSaveTimer =
        null;


    saveCharacters(
        characters
    );
}


// ============================================================
// 離開頁面時確保資料已儲存
// ============================================================

window.addEventListener(
    "pagehide",
    () => {

        flushCharacterSave();
    }
);


// ============================================================
// 頁面初始化
// ============================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        renderDetailPoster();
    }
);


// ============================================================
// 渲染角色詳細頁
// ============================================================

function renderDetailPoster() {

    const char =
        characters.find(
            c =>
                String(c.id) ===
                String(currentEditingId)
        );


    if (!char) {

        location.href =
            "index.html";

        return;
    }


    const container =
        document.getElementById(
            "detailContainer"
        );


    if (!container) return;


    const avatarImg =
        char.avatar ||
        DEFAULT_AVATAR_SVG;


    const fullBodyImg =
        char.fullBodyAvatar ||
        char.avatar ||
        DEFAULT_AVATAR_SVG;


    const tags =
        Array.isArray(
            char.tags
        )
            ? char.tags
            : [];


    container.innerHTML = `
    <div class="detail-poster-container ${isDetailEditMode
            ? "is-editing"
            : ""
        }">

      <div class="poster-top-bar">

        <div
          style="
            display:flex;
            align-items:center;
            gap:8px;
            flex-wrap:wrap;
          "
        >

          <span
            class="poster-mode-badge ${isDetailEditMode
            ? "editing"
            : ""
        }"
          >
            ${isDetailEditMode
            ? "編輯模式"
            : "預覽模式"
        }
          </span>


          <button
            class="btn"
            onclick="toggleDetailEditMode()"
          >
            ${isDetailEditMode
            ? "完成編輯"
            : "✏️ 編輯資料"
        }
          </button>


          ${isDetailEditMode
            ? `<button class="btn" onclick="cancelDetailEdit()">取消</button>`
            : ""
        }

          <button
            class="btn btn-danger"
            onclick="deleteCharacter()"
          >
            刪除
          </button>

        </div>


        <button
          class="btn btn-search"
          onclick="location.href='index.html'"
        >
          返回大廳
        </button>

      </div>


      <p class="detail-save-hint">
        ${isDetailEditMode
            ? "編輯中：打字與調整會自動儲存；按「取消」會還原成進入編輯前的樣子。"
            : "預覽模式：按「✏️ 編輯資料」修改，修改會自動儲存。"}
      </p>

      <div class="poster-grid">


        <!-- ==================================================
             左側
        =================================================== -->

        <div class="poster-left-panel">


          <!-- 頭像 + 名稱 -->

          <div class="poster-header-group">

            <div class="poster-avatar-box">

              <img
                class="poster-avatar-img"
                src="${escapeHtmlAttribute(
            avatarImg
        )}"
                onerror="
                  this.onerror=null;
                  this.src=DEFAULT_AVATAR_SVG;
                "
              >


              ${isDetailEditMode
            ? `
                    <button
                      class="btn"
                      style="
                        position:absolute;
                        bottom:4px;
                        right:4px;
                        font-size:10px;
                        padding:2px 6px;
                        background:var(--surface,#fff);
                      "
                      onclick="triggerImageChange('avatar')"
                    >
                      📷 更換
                    </button>
                  `
            : ""
        }

            </div>


            <div style="flex:1;">

              <input
                type="text"
                class="poster-name-input editable-field"
                value="${escapeHtmlAttribute(
            char.name || ""
        )}"
                placeholder="角色名稱"
                ${!isDetailEditMode
            ? "readonly"
            : ""
        }
                oninput="
                  updateCurrentChar(
                    'name',
                    this.value
                  )
                "
              >


              <div
                style="margin-top:8px;"
                class="card-tags"
              >
                ${tags
            .map(
                tag =>
                    `<span class="tag-badge">${escapeHtml(
                        tag
                    )}</span>`
            )
            .join("")}
              </div>

            </div>

          </div>


          <!-- =================================================
               經典台詞
          ================================================== -->

          <div class="poster-section-block">

            <div class="poster-section-label">
              經典台詞 / 標語
            </div>


            <input
              type="text"
              class="poster-quote-input editable-field"
              value="${escapeHtmlAttribute(
                char.quote || ""
            )}"
              placeholder="${isDetailEditMode
            ? "點擊輸入台詞..."
            : "（無台詞）"
        }"
              ${!isDetailEditMode
            ? "readonly"
            : ""
        }
              oninput="
                updateCurrentChar(
                  'quote',
                  this.value
                )
              "
            >

          </div>


          <!-- =================================================
               背景設定
          ================================================== -->

          <div class="poster-section-block">

            <div class="poster-section-label">
              設定與故事背景
            </div>


            <textarea
              class="poster-bio-textarea editable-field"
              placeholder="${isDetailEditMode
            ? "點擊輸入背景設定..."
            : "（無背景設定）"
        }"
              ${!isDetailEditMode
            ? "readonly"
            : ""
        }
              oninput="
                updateCurrentChar(
                  'bio',
                  this.value
                )
              "
            >${escapeHtml(
            char.bio || ""
        )}</textarea>

          </div>


          <!-- 代表色 -->
          <div class="poster-section-block">
            <div class="poster-section-label">代表色</div>
            <div class="detail-color-row">
              ${DEFAULT_COLORS.map(color => `
                <button type="button"
                  class="detail-color-swatch ${char.color === color ? "active" : ""}"
                  style="background:${color};"
                  ${!isDetailEditMode ? "disabled" : ""}
                  onclick="updateDetailColor('${color}')"
                  aria-label="代表色 ${color}"></button>
              `).join("")}
              <input type="color"
                value="${escapeHtmlAttribute(char.color || "#E57373")}"
                ${!isDetailEditMode ? "disabled" : ""}
                oninput="updateDetailColor(this.value)"
                aria-label="自訂代表色">
            </div>
          </div>


          <!-- 資料夾 -->
          <div class="poster-section-block">
            <div class="poster-section-label">資料夾</div>
            ${renderDetailFolderRow(char)}
          </div>


          <!-- 座標軸數值 -->
          <div class="poster-section-block">
            <div class="poster-section-label">座標圖位置（各座標軸）</div>
            ${renderDetailAxisRows(char)}
            <p class="detail-save-hint" style="margin:8px 0 0;">
              滑桿往左越偏左邊的詞、往右越偏右邊的詞；「清除」表示這條軸還沒設定，會回到座標圖的待放置區。
            </p>
          </div>

        </div>


        <!-- ==================================================
             右側立繪
        =================================================== -->

        <div class="poster-right-panel">

          <div class="poster-fullbody-box">

            <img
              class="poster-fullbody-img"
              src="${escapeHtmlAttribute(
            fullBodyImg
        )}"
              onerror="
                this.onerror=null;
                this.src=DEFAULT_AVATAR_SVG;
              "
            >


            ${isDetailEditMode
            ? `
                  <button
                    class="btn"
                    style="
                      position:absolute;
                      top:8px;
                      right:8px;
                      font-size:11px;
                      padding:4px 8px;
                      background:var(--surface,#fff);
                      box-shadow:
                        0 2px 6px rgba(0,0,0,0.15);
                    "
                    onclick="
                      triggerImageChange(
                        'fullBodyAvatar'
                      )
                    "
                  >
                    📷 更換立繪
                  </button>
                `
            : ""
        }

          </div>

        </div>

      </div>

    </div>
    `;
}


// ============================================================
// HTML 跳脫
// ============================================================

function escapeHtml(
    value
) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}


function escapeHtmlAttribute(
    value
) {

    return escapeHtml(
        value
    );
}


// ============================================================
// 編輯模式
// ============================================================

let detailEditSnapshot = null;
let detailFolderSnapshot = null;

function toggleDetailEditMode() {

    if (isDetailEditMode) {
        flushCharacterSave();
        detailEditSnapshot = null;
        detailFolderSnapshot = null;
        isDetailEditMode = false;
        renderDetailPoster();
        showToast("已儲存");
        return;
    }

    const char = characters.find(
        c => String(c.id) === String(currentEditingId)
    );
    detailEditSnapshot = char
        ? JSON.parse(JSON.stringify(char))
        : null;
    detailFolderSnapshot = getFolders();

    isDetailEditMode = true;
    renderDetailPoster();
}

function cancelDetailEdit() {
    if (detailEditSnapshot) {
        const index = characters.findIndex(
            c => String(c.id) === String(currentEditingId)
        );
        if (index >= 0) {
            characters[index] =
                JSON.parse(JSON.stringify(detailEditSnapshot));
        }
        detailEditSnapshot = null;
        // 編輯期間新建的資料夾也一起還原
        if (detailFolderSnapshot) {
            saveFolders(detailFolderSnapshot);
            detailFolderSnapshot = null;
        }
        clearTimeout(characterSaveTimer);
        characterSaveTimer = null;
        saveCharacters(characters);
    }
    isDetailEditMode = false;
    renderDetailPoster();
    showToast("已取消，還原成編輯前的樣子");
}


// ============================================================
// 更換圖片
// ============================================================

function triggerImageChange(
    field
) {

    const method =
        confirm(
            "請選擇圖片更換方式：\n\n" +
            "【確定】➔ 貼上網路圖片 URL\n" +
            "【取消】➔ 從手機選擇圖片檔案"
        );


    // ========================================================
    // 使用 URL
    // ========================================================

    if (method) {

        const url =
            prompt(
                "請貼上圖片網址 (URL)："
            );


        if (
            url &&
            url.trim()
        ) {

            updateCurrentChar(
                field,
                url.trim()
            );


            flushCharacterSave();


            renderDetailPoster();
        }


        return;
    }


    // ========================================================
    // 選擇本機圖片
    // ========================================================

    const fileInput =
        document.createElement(
            "input"
        );


    fileInput.type =
        "file";


    fileInput.accept =
        "image/*";


    fileInput.onchange =
        event => {

            const file =
                event.target.files &&
                event.target.files[0];


            if (!file) return;


            const reader =
                new FileReader();


            reader.onload =
                event => {

                    const img =
                        new Image();


                    img.onload =
                        () => {

                            const canvas =
                                document.createElement(
                                    "canvas"
                                );


                            const ctx =
                                canvas.getContext(
                                    "2d"
                                );


                            const MAX_SIZE =
                                field ===
                                    "fullBodyAvatar"
                                    ? 800
                                    : 400;


                            let width =
                                img.naturalWidth ||
                                img.width;


                            let height =
                                img.naturalHeight ||
                                img.height;


                            if (
                                width <= 0 ||
                                height <= 0
                            ) {

                                alert(
                                    "圖片尺寸無法讀取。"
                                );

                                return;
                            }


                            // ------------------------------------------------
                            // 縮小圖片
                            // ------------------------------------------------

                            if (
                                width > height
                            ) {

                                if (
                                    width >
                                    MAX_SIZE
                                ) {

                                    const scale =
                                        MAX_SIZE /
                                        width;


                                    width *=
                                        scale;


                                    height *=
                                        scale;
                                }

                            } else {

                                if (
                                    height >
                                    MAX_SIZE
                                ) {

                                    const scale =
                                        MAX_SIZE /
                                        height;


                                    width *=
                                        scale;


                                    height *=
                                        scale;
                                }
                            }


                            canvas.width =
                                Math.round(
                                    width
                                );


                            canvas.height =
                                Math.round(
                                    height
                                );


                            ctx.drawImage(
                                img,
                                0,
                                0,
                                canvas.width,
                                canvas.height
                            );


                            // ------------------------------------------------
                            // 壓縮
                            // ------------------------------------------------

                            let imageData;


                            try {

                                imageData =
                                    canvas.toDataURL(
                                        "image/webp",
                                        0.8
                                    );

                            } catch (
                            error
                            ) {

                                imageData =
                                    canvas.toDataURL(
                                        "image/jpeg",
                                        0.8
                                    );
                            }


                            updateCurrentChar(
                                field,
                                imageData
                            );


                            flushCharacterSave();


                            renderDetailPoster();
                        };


                    img.onerror =
                        () => {

                            alert(
                                "圖片讀取失敗。"
                            );
                        };


                    img.src =
                        event.target.result;
                };


            reader.readAsDataURL(
                file
            );
        };


    fileInput.click();
}


// ============================================================
// 修改目前角色
// ============================================================

function updateCurrentChar(
    field,
    value
) {

    const char =
        characters.find(
            c =>
                String(c.id) ===
                String(currentEditingId)
        );


    if (!char) return;


    char[field] =
        value;


    // 不直接寫 localStorage。
    // 連續輸入時 400ms 內只會真正儲存一次。
    scheduleCharacterSave();
}


// ============================================================
// 刪除角色
// ============================================================

function deleteCharacter() {

    const confirmed =
        confirm(
            "確定要刪除這個角色嗎？\n\n" +
            "這也會刪除這個角色相關的關係與關係圖位置。"
        );


    if (!confirmed) {
        return;
    }


    // 先取消可能還沒完成的 debounce 儲存。
    flushCharacterSave();


    const deletedId =
        String(
            currentEditingId
        );


    characters =
        characters.filter(
            c =>
                String(c.id) !==
                deletedId
        );


    saveCharacters(
        characters
    );


    cleanupCharacterReferences([
        deletedId
    ]);


    location.href =
        "index.html";
}

// ============================================================
// 代表色與座標軸滑桿
// ============================================================

function renderDetailFolderRow(char) {
    const current = getCharacterFolder(char);

    if (!isDetailEditMode) {
        return `<div class="detail-folder-current">${
            current
                ? `📁 ${escapeHtml(current)}`
                : "未分組"
        }</div>`;
    }

    const options = [
        `<option value="" ${current === "" ? "selected" : ""}>未分組</option>`,
        ...getAllFolderNames(characters).map(folder =>
            `<option value="${escapeHtmlAttribute(folder)}" ${
                folder === current ? "selected" : ""
            }>📁 ${escapeHtml(folder)}</option>`
        )
    ].join("");

    return `
      <div class="detail-folder-row">
        <select id="detailFolderSelect" aria-label="資料夾"
          onchange="updateDetailFolder(this.value)">${options}</select>
        <input type="text" id="detailNewFolderInput"
          placeholder="或輸入新資料夾名稱"
          onkeydown="if(event.key==='Enter'){event.preventDefault();createDetailFolder();}">
        <button type="button" class="btn" onclick="createDetailFolder()">
          ＋ 新增並指定
        </button>
      </div>`;
}


function updateDetailFolder(value) {
    const char = characters.find(
        c => String(c.id) === String(currentEditingId)
    );
    if (!char) return;
    char.folder = value;
    if (value) ensureFolder(value);
    scheduleCharacterSave();
}


function createDetailFolder() {
    const input = document.getElementById("detailNewFolderInput");
    const name = input ? input.value.trim() : "";
    if (!name) return;
    const char = characters.find(
        c => String(c.id) === String(currentEditingId)
    );
    if (!char) return;
    ensureFolder(name);
    char.folder = name;
    flushCharacterSave();
    saveCharacters(characters);
    renderDetailPoster();
    showToast(`已把角色放進資料夾「${name}」`);
}


function loadDetailMatrixAxes() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("oc_matrix_axes") || "null"
        );
        if (Array.isArray(saved) && saved.length >= 2) return saved;
    } catch (_) { }
    return [
        { id: "axis_1", leftTop: "理性", rightBottom: "感性" },
        { id: "axis_2", leftTop: "秩序", rightBottom: "混沌" }
    ];
}

function renderDetailAxisRows(char) {
    const axes = loadDetailMatrixAxes();
    return axes.map(axis => {
        const raw = char.matrixValues
            ? char.matrixValues[axis.id]
            : undefined;
        const hasValue =
            raw !== undefined && raw !== null && raw !== "" &&
            Number.isFinite(Number(raw));
        // 資料語意：100 = leftTop 端。滑桿左邊放 leftTop，
        // 所以滑桿位置 = 100 - 數值。
        const sliderPos = hasValue ? 100 - Number(raw) : 50;
        return `
          <div class="detail-axis-row">
            <span class="axis-end">${escapeHtml(axis.leftTop)}</span>
            <input type="range" min="0" max="100" step="1"
              value="${sliderPos}"
              ${!isDetailEditMode ? "disabled" : ""}
              oninput="updateDetailAxisValue('${escapeHtmlAttribute(axis.id)}', this)">
            <span class="axis-end right">${escapeHtml(axis.rightBottom)}</span>
            <span class="axis-value" id="detailAxisValue-${escapeHtmlAttribute(axis.id)}">
              ${hasValue ? Number(raw) : "未設定"}
            </span>
          </div>
          ${isDetailEditMode && hasValue ? `
          <div style="text-align:right;margin:-2px 0 4px;">
            <button class="btn" style="padding:2px 12px;font-size:12px;"
              onclick="clearDetailAxisValue('${escapeHtmlAttribute(axis.id)}')">
              清除這條軸
            </button>
          </div>` : ""}
        `;
    }).join("");
}

function updateDetailAxisValue(axisId, slider) {
    const char = characters.find(
        c => String(c.id) === String(currentEditingId)
    );
    if (!char) return;
    if (!char.matrixValues || typeof char.matrixValues !== "object") {
        char.matrixValues = {};
    }
    const value = 100 - Number(slider.value);
    char.matrixValues[axisId] = value;
    const label = document.getElementById(
        `detailAxisValue-${axisId}`
    );
    if (label) label.textContent = value;
    scheduleCharacterSave();
}

function clearDetailAxisValue(axisId) {
    const char = characters.find(
        c => String(c.id) === String(currentEditingId)
    );
    if (!char || !char.matrixValues) return;
    delete char.matrixValues[axisId];
    scheduleCharacterSave();
    renderDetailPoster();
}

function updateDetailColor(color) {
    updateCurrentChar("color", color);
    document.querySelectorAll(".detail-color-swatch")
        .forEach(swatch => {
            swatch.classList.toggle(
                "active",
                swatch.getAttribute("aria-label") ===
                    `代表色 ${color}`
            );
        });
}
