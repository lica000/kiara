// ============================================================
// 角色大廳
// ============================================================

let characters = getCharacters();

let activeSelectedTags = [];
let isNoTagsOnly = false;
// 資料夾篩選（單選）：null = 全部，"" = 未分組，其他 = 資料夾名稱
let activeFolderFilter = null;


// ============================================================
// 頁面初始化
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
    renderHall();
});


// ============================================================
// 角色大廳
// ============================================================

function renderHall() {
    const grid =
        document.getElementById("characterGrid");

    if (!grid) return;

    renderTagFilterBar();
    renderFolderFilterBar();

    grid.innerHTML = "";


    // --------------------------------------------------------
    // 建立角色按鈕
    // --------------------------------------------------------

    const addCard =
        document.createElement("div");

    addCard.className =
        "card card-add";

    addCard.innerText =
        "+ 建立角色";

    addCard.onclick =
        createNewCharacter;

    grid.appendChild(addCard);


    // --------------------------------------------------------
    // 搜尋
    // --------------------------------------------------------

    const searchInput =
        document.getElementById("searchInput");

    const keyword =
        searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";


    // --------------------------------------------------------
    // 篩選角色
    // --------------------------------------------------------

    const filtered =
        characters.filter(char => {

            const name =
                String(char.name || "")
                    .toLowerCase();

            const tags =
                Array.isArray(char.tags)
                    ? char.tags
                    : [];


            const matchKeyword =
                !keyword ||
                name.includes(keyword) ||
                tags.some(tag =>
                    String(tag)
                        .toLowerCase()
                        .includes(keyword)
                );


            const matchNoTags =
                !isNoTagsOnly ||
                tags.length === 0;


            const matchTags =
                activeSelectedTags.length === 0 ||
                activeSelectedTags.every(tag =>
                    tags.includes(tag)
                );


            const matchFolder =
                activeFolderFilter === null ||
                getCharacterFolder(char) === activeFolderFilter;


            return (
                matchKeyword &&
                matchNoTags &&
                matchTags &&
                matchFolder
            );
        });


    // --------------------------------------------------------
    // 排序（不動原始資料順序）
    // --------------------------------------------------------

    const sortMode =
        document.getElementById("hallSortSelect")?.value || "default";

    const sorted = [...filtered];
    if (sortMode === "name") {
        sorted.sort((a, b) =>
            String(a.name || "").localeCompare(
                String(b.name || ""), "zh-Hant"
            )
        );
    } else if (sortMode === "tags") {
        sorted.sort((a, b) =>
            (Array.isArray(b.tags) ? b.tags.length : 0) -
            (Array.isArray(a.tags) ? a.tags.length : 0)
        );
    }

    const countEl = document.getElementById("hallCount");
    if (countEl) {
        countEl.textContent =
            sorted.length === characters.length
                ? `共 ${characters.length} 位角色`
                : `顯示 ${sorted.length} / 共 ${characters.length} 位`;
    }

    if (sorted.length === 0) {
        const empty = document.createElement("div");
        empty.className = "hall-empty";
        empty.textContent = characters.length === 0
            ? "還沒有角色，點左邊的「+ 建立角色」開始吧。"
            : "找不到符合的角色，試著清除搜尋或取消一些標籤篩選。";
        grid.appendChild(empty);
    }


    // --------------------------------------------------------
    // 角色卡片 Template
    // --------------------------------------------------------

    const template =
        document.getElementById(
            "characterCardTemplate"
        );

    if (!template) return;


    sorted.forEach(char => {

        const clone =
            template.content.cloneNode(true);

        const card =
            clone.querySelector(".card");

        const imgEl =
            clone.querySelector(".card-avatar");

        const avatarWrapper =
            clone.querySelector(
                ".card-avatar-wrapper"
            );

        const titleEl =
            clone.querySelector(
                ".card-title"
            );

        const tagsContainer =
            clone.querySelector(
                ".card-tags"
            );

        const addBtnWrapper =
            clone.querySelector(
                ".tag-add-btn-wrapper"
            );


        // ----------------------------------------------------
        // 點卡片進入詳情
        // ----------------------------------------------------

        card.onclick = () => {
            location.href =
                `detail.html?id=${encodeURIComponent(char.id)}`;
        };


        // ----------------------------------------------------
        // 頭像
        // ----------------------------------------------------

        imgEl.src =
            char.avatar ||
            DEFAULT_AVATAR_SVG;

        imgEl.onerror = () => {
            imgEl.onerror = null;
            imgEl.src = DEFAULT_AVATAR_SVG;
        };


        avatarWrapper.onclick = event => {
            event.stopPropagation();

            location.href =
                `detail.html?id=${encodeURIComponent(char.id)}`;
        };


        // ----------------------------------------------------
        // 名稱
        // ----------------------------------------------------

        titleEl.textContent =
            char.name || "未命名";

        titleEl.onclick = event => {
            event.stopPropagation();

            location.href =
                `detail.html?id=${encodeURIComponent(char.id)}`;
        };

        // 代表色識別條
        card.style.boxShadow =
            `inset 0 5px 0 ${char.color || "#E57373"}, var(--shadow)`;

        // 台詞摘要
        if (char.quote) {
            const quoteEl = document.createElement("div");
            quoteEl.className = "card-quote";
            quoteEl.textContent = `「${char.quote}」`;
            titleEl.after(quoteEl);
        }


        // ----------------------------------------------------
        // 標籤
        // ----------------------------------------------------

        const tags =
            Array.isArray(char.tags)
                ? char.tags
                : [];


        tags.forEach(tag => {

            const tagBadge =
                document.createElement("span");

            tagBadge.className =
                "tag-badge";


            const tagText =
                document.createElement("span");

            tagText.textContent =
                tag;


            const removeBtn =
                document.createElement("span");

            removeBtn.className =
                "remove-tag-btn";

            removeBtn.innerHTML =
                "&times;";


            removeBtn.onclick = event => {
                event.stopPropagation();

                removeTag(
                    char.id,
                    tag
                );
            };


            tagBadge.appendChild(tagText);
            tagBadge.appendChild(removeBtn);


            tagsContainer.insertBefore(
                tagBadge,
                addBtnWrapper
            );
        });


        // ----------------------------------------------------
        // 標籤選單
        // ----------------------------------------------------

        const tagMenu =
            clone.querySelector(
                ".tag-select-menu"
            );

        const tagBtn =
            clone.querySelector(
                ".tag-add-btn"
            );

        const tagInput =
            clone.querySelector(
                ".tag-menu-input"
            );

        const listContainer =
            clone.querySelector(
                ".tag-options-list"
            );


        tagMenu.id =
            `tagMenu-${char.id}`;

        tagInput.id =
            `tagMenuInput-${char.id}`;

        listContainer.id =
            `tagMenuList-${char.id}`;


        // 開啟標籤選單
        tagBtn.onclick =
            event => {
                toggleTagMenu(
                    char.id,
                    event
                );
            };


        // 防止點擊輸入框關閉選單
        tagInput.onclick =
            event => {
                event.stopPropagation();
            };


        // 搜尋標籤
        tagInput.oninput =
            () => {
                renderTagMenuOptions(
                    char.id
                );
            };


        // Enter 新增標籤
        tagInput.onkeydown =
            event => {

                if (event.key !== "Enter") {
                    return;
                }

                event.preventDefault();

                createAndAddTag(
                    char.id
                );
            };


        // ----------------------------------------------------
        // 資料夾快速指定
        // ----------------------------------------------------

        const cardBody =
            clone.querySelector(".card-body");

        const folderRow =
            document.createElement("div");

        folderRow.className = "card-folder-row";

        const folderSelect =
            document.createElement("select");

        folderSelect.className = "card-folder-select";
        folderSelect.setAttribute("aria-label", "指定資料夾");
        folderSelect.title = "指定資料夾";

        const ungroupedOption =
            document.createElement("option");
        ungroupedOption.value = "";
        ungroupedOption.textContent = "📁 未分組";
        folderSelect.appendChild(ungroupedOption);

        getAllFolderNames(characters).forEach(folder => {
            const option = document.createElement("option");
            option.value = folder;
            option.textContent = `📁 ${folder}`;
            folderSelect.appendChild(option);
        });

        folderSelect.value = getCharacterFolder(char);

        folderSelect.onclick = event => {
            event.stopPropagation();
        };

        folderSelect.onchange = event => {
            event.stopPropagation();
            char.folder = folderSelect.value;
            if (char.folder) ensureFolder(char.folder);
            saveCharacters(characters);
            renderHall();
        };

        folderRow.appendChild(folderSelect);
        cardBody.appendChild(folderRow);


        grid.appendChild(clone);
    });
}


// ============================================================
// 資料夾篩選列與管理
// ============================================================

function renderFolderFilterBar() {
    const container =
        document.getElementById("folderFilterList");
    if (!container) return;

    container.innerHTML = "";

    const folderNames = getAllFolderNames(characters);

    // 選中的資料夾被刪掉/改名後，回到全部
    if (
        activeFolderFilter !== null &&
        activeFolderFilter !== "" &&
        !folderNames.includes(activeFolderFilter)
    ) {
        activeFolderFilter = null;
    }

    const countOf = folder =>
        characters.filter(
            char => getCharacterFolder(char) === folder
        ).length;

    const makeChip = (value, label, count) => {
        const chip = document.createElement("div");
        chip.className =
            `filter-tag-chip ${activeFolderFilter === value
                ? "selected"
                : ""
            }`;
        chip.textContent = `${label}（${count}）`;
        chip.onclick = () => {
            activeFolderFilter = value;
            renderHall();
        };
        container.appendChild(chip);
    };

    makeChip(null, "全部", characters.length);
    makeChip("", "未分組", countOf(""));
    folderNames.forEach(folder =>
        makeChip(folder, `📁 ${folder}`, countOf(folder))
    );

    // 選中某個資料夾時，顯示改名/刪除
    const actions =
        document.getElementById("folderManageActions");
    if (actions) {
        actions.innerHTML = "";
        if (activeFolderFilter) {
            const renameBtn = document.createElement("button");
            renameBtn.className = "btn";
            renameBtn.textContent = "改名";
            renameBtn.onclick = renameSelectedFolder;

            const deleteBtn = document.createElement("button");
            deleteBtn.className = "btn btn-danger";
            deleteBtn.textContent = "刪除資料夾";
            deleteBtn.onclick = deleteSelectedFolder;

            actions.append(renameBtn, deleteBtn);
        }
    }
}


function addFolderFromHall() {
    const name = prompt("新資料夾名稱（例如作品名、陣營）：");
    if (name === null) return;
    const clean = name.trim();
    if (!clean) return;
    if (getAllFolderNames(characters).includes(clean)) {
        showToast(`資料夾「${clean}」已經有了`);
        activeFolderFilter = clean;
        renderHall();
        return;
    }
    ensureFolder(clean);
    activeFolderFilter = clean;
    renderHall();
    showToast(`已新增資料夾「${clean}」，在角色卡下方選單把角色放進來`);
}


function renameSelectedFolder() {
    const oldName = activeFolderFilter;
    if (!oldName) return;
    const name = prompt("資料夾新名稱：", oldName);
    if (name === null) return;
    const clean = name.trim();
    if (!clean || clean === oldName) return;
    renameFolder(oldName, clean);
    characters = getCharacters();
    activeFolderFilter = clean;
    renderHall();
    showToast(`資料夾已改名為「${clean}」`);
}


function deleteSelectedFolder() {
    const name = activeFolderFilter;
    if (!name) return;
    const count = characters.filter(
        char => getCharacterFolder(char) === name
    ).length;
    const confirmed = confirm(
        `確定要刪除資料夾「${name}」嗎？\n\n` +
        `裡面的 ${count} 位角色不會被刪除，只會變成未分組。`
    );
    if (!confirmed) return;
    deleteFolder(name);
    characters = getCharacters();
    activeFolderFilter = null;
    renderHall();
    showToast(`已刪除資料夾「${name}」，角色變成未分組`);
}


// ============================================================
// 標籤篩選列
// ============================================================

function renderTagFilterBar() {

    const container =
        document.getElementById(
            "tagFilterList"
        );

    if (!container) return;

    container.innerHTML = "";


    // --------------------------------------------------------
    // 無標籤
    // --------------------------------------------------------

    const noTagChip =
        document.createElement("div");

    noTagChip.className =
        `filter-tag-chip ${isNoTagsOnly
            ? "selected"
            : ""
        }`;

    noTagChip.textContent =
        "無標籤";


    noTagChip.onclick = () => {

        isNoTagsOnly =
            !isNoTagsOnly;

        renderHall();
    };


    container.appendChild(
        noTagChip
    );


    // --------------------------------------------------------
    // 所有標籤
    // --------------------------------------------------------

    const tagSet =
        new Set();


    characters.forEach(char => {

        if (!Array.isArray(char.tags)) {
            return;
        }

        char.tags.forEach(tag => {
            tagSet.add(tag);
        });
    });


    const allTags =
        Array.from(tagSet).sort();


    allTags.forEach(tag => {

        const chip =
            document.createElement("div");

        chip.className =
            `filter-tag-chip ${activeSelectedTags.includes(tag)
                ? "selected"
                : ""
            }`;

        chip.textContent =
            tag;


        chip.onclick = () => {

            if (
                activeSelectedTags.includes(tag)
            ) {

                activeSelectedTags =
                    activeSelectedTags.filter(
                        t => t !== tag
                    );

            } else {

                activeSelectedTags.push(tag);
            }

            renderHall();
        };


        container.appendChild(
            chip
        );
    });
}


// ============================================================
// 移除角色標籤
// ============================================================

function removeTag(charId, tagText) {

    const char =
        characters.find(
            c => String(c.id) === String(charId)
        );

    if (!char) return;


    char.tags =
        Array.isArray(char.tags)
            ? char.tags.filter(
                tag => tag !== tagText
            )
            : [];


    saveCharacters(
        characters
    );

    renderHall();
}


// ============================================================
// 開關標籤選單
// ============================================================

function toggleTagMenu(charId, event) {

    if (event) {
        event.stopPropagation();
    }


    const menu =
        document.getElementById(
            `tagMenu-${charId}`
        );

    if (!menu) return;


    const isOpen =
        menu.classList.contains("show");


    // 先關閉所有其他選單
    document
        .querySelectorAll(
            ".tag-select-menu"
        )
        .forEach(otherMenu => {

            otherMenu.classList.remove(
                "show"
            );
        });


    if (!isOpen) {

        menu.classList.add("show");

        renderTagMenuOptions(
            charId
        );


        const input =
            document.getElementById(
                `tagMenuInput-${charId}`
            );


        if (input) {

            setTimeout(
                () => input.focus(),
                0
            );
        }
    }
}


// ============================================================
// 標籤選單內容
// ============================================================

function renderTagMenuOptions(charId) {

    const char =
        characters.find(
            c => String(c.id) === String(charId)
        );


    const listContainer =
        document.getElementById(
            `tagMenuList-${charId}`
        );


    const inputEl =
        document.getElementById(
            `tagMenuInput-${charId}`
        );


    if (
        !char ||
        !listContainer ||
        !inputEl
    ) {
        return;
    }


    const searchVal =
        inputEl.value
            .trim()
            .toLowerCase();


    const charTags =
        Array.isArray(char.tags)
            ? char.tags
            : [];


    // --------------------------------------------------------
    // 收集所有標籤
    // --------------------------------------------------------

    const tagSet =
        new Set();


    characters.forEach(c => {

        if (!Array.isArray(c.tags)) {
            return;
        }

        c.tags.forEach(tag => {
            tagSet.add(tag);
        });
    });


    const availableTags =
        Array.from(tagSet).filter(tag => {

            return (
                !charTags.includes(tag) &&
                String(tag)
                    .toLowerCase()
                    .includes(searchVal)
            );
        });


    listContainer.innerHTML = "";


    // --------------------------------------------------------
    // 新增標籤
    // --------------------------------------------------------

    if (
        availableTags.length === 0 &&
        searchVal
    ) {

        const item =
            document.createElement("div");

        item.className =
            "tag-option-item";

        item.textContent =
            `新增「${inputEl.value.trim()}」`;


        item.onclick = event => {

            event.stopPropagation();

            createAndAddTag(
                charId
            );
        };


        listContainer.appendChild(
            item
        );

        return;
    }


    // --------------------------------------------------------
    // 已存在標籤
    // --------------------------------------------------------

    availableTags.forEach(tag => {

        const item =
            document.createElement("div");

        item.className =
            "tag-option-item";

        item.textContent =
            tag;


        item.onclick = event => {

            event.stopPropagation();


            if (
                !Array.isArray(char.tags)
            ) {
                char.tags = [];
            }


            if (
                !char.tags.includes(tag)
            ) {
                char.tags.push(tag);
            }


            saveCharacters(
                characters
            );

            renderHall();
        };


        listContainer.appendChild(
            item
        );
    });
}


// ============================================================
// 建立新角色
// ============================================================

function createNewCharacter() {

    const newChar =
        createCharacterData({

            id:
                Date.now().toString() +
                Math.random()
                    .toString(36)
                    .substring(2, 7),

            name:
                "新角色",

            color:
                DEFAULT_COLORS[
                characters.length %
                DEFAULT_COLORS.length
                ],

            avatar: "",
            fullBodyAvatar: "",

            tags: [],

            quote: "",
            bio: "",

            matrixValues: {},
            radarValues: {}
        });


    characters.push(
        newChar
    );


    saveCharacters(
        characters
    );


    location.href =
        `detail.html?id=${encodeURIComponent(newChar.id)}`;
}
// ============================================================
// 點擊其他地方關閉標籤選單
// ============================================================

document.addEventListener(
    "click",
    event => {

        if (
            event.target.closest(
                ".tag-add-btn-wrapper"
            ) ||
            event.target.closest(
                ".tag-select-menu"
            )
        ) {
            return;
        }


        document
            .querySelectorAll(
                ".tag-select-menu"
            )
            .forEach(menu => {

                menu.classList.remove(
                    "show"
                );
            });
    }
);

// ============================================================
// 清除搜尋與篩選
// ============================================================

function clearHallSearch() {
    const input = document.getElementById("searchInput");
    if (input) input.value = "";
    activeSelectedTags = [];
    isNoTagsOnly = false;
    activeFolderFilter = null;
    renderHall();
}
