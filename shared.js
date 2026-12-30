// ============================================================
// OC Hub - 共用資料核心
// ============================================================
//
// 新資料主要儲存在：
//     oc_hub_data
//
// 為了讓目前舊版頁面可以繼續運作，
// 暫時保留：
//     oc_characters
//     oc_relations
//     oc_radar_stats
//     oc_relation_positions
//     oc_matrix_axes
//
// 之後等各頁面逐步改完，再移除舊格式。
// ============================================================


// ============================================================
// 預設資料
// ============================================================

const DEFAULT_AVATAR_SVG =
    "data:image/svg+xml;utf8," +
    "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'>" +
    "<rect width='100%' height='100%' fill='%23e9ecef'/>" +
    "<text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%23adb5bd' font-size='14'>無圖片</text>" +
    "</svg>";


const DEFAULT_COLORS = [
    "#E57373",
    "#FFB74D",
    "#FFF176",
    "#81C784",
    "#4DD0E1",
    "#7986CB",
    "#BA68C8",
    "#A1887F"
];


const OC_DATA_KEY = "oc_hub_data";


// ============================================================
// ID
// ============================================================

function makeId(prefix = "id") {
    return (
        prefix +
        "_" +
        Date.now().toString(36) +
        "_" +
        Math.random()
            .toString(36)
            .slice(2, 8)
    );
}


// ============================================================
// 建立角色資料
// ============================================================
//
// 注意：
// 目前舊版頁面還會直接修改：
//     char.color
//     char.avatar
//     char.fullBodyAvatar
//
// 所以在相容期間，舊欄位優先。
// 同時仍然寫入新版結構。
// ============================================================

function createCharacterData(data = {}) {

    // --------------------------------------------------------
    // 顏色
    // --------------------------------------------------------

    const representativeColor =
        data.color ??
        data.appearance?.representativeColor ??
        DEFAULT_COLORS[0];


    // --------------------------------------------------------
    // 頭像
    // --------------------------------------------------------

    const avatar =
        data.avatar ??
        data.images?.avatar ??
        "";


    // --------------------------------------------------------
    // 立繪
    // --------------------------------------------------------

    const fullBody =
        data.fullBodyAvatar ??
        data.images?.fullBody ??
        "";


    return {

        // ----------------------------------------------------
        // 基本
        // ----------------------------------------------------

        id:
            data.id ||
            makeId("char"),

        name:
            data.name ||
            "新角色",


        // ----------------------------------------------------
        // 舊版欄位
        // ----------------------------------------------------
        // 暫時不能刪，舊頁面還在使用。

        color:
            representativeColor,

        avatar:
            avatar,

        fullBodyAvatar:
            fullBody,


        // ----------------------------------------------------
        // 新版圖片結構
        // ----------------------------------------------------
        // 之後詳細頁會再擴充成多張圖片、
        // 不同時期、表情、服裝等等。
        //
        // 現階段先保持目前結構，不破壞舊頁面。

        images: {

            avatar:
                avatar,

            fullBody:
                fullBody,

            other:
                Array.isArray(data.images?.other)
                    ? data.images.other
                    : []
        },


        // ----------------------------------------------------
        // 基本資料
        // ----------------------------------------------------

        basic: {

            height:
                data.basic?.height ??
                data.height ??
                null,

            age:
                data.basic?.age ??
                data.age ??
                "",

            birthday:
                data.basic?.birthday ??
                data.birthday ??
                "",

            gender:
                data.basic?.gender ??
                data.gender ??
                "",

            occupation:
                data.basic?.occupation ??
                data.occupation ??
                ""
        },


        // ----------------------------------------------------
        // 外觀
        // ----------------------------------------------------

        appearance: {

            representativeColor:
                representativeColor,

            hairColor:
                data.appearance?.hairColor ??
                "",

            eyeColor:
                data.appearance?.eyeColor ??
                ""
        },


        // ----------------------------------------------------
        // 其他角色資料
        // ----------------------------------------------------

        tags:
            Array.isArray(data.tags)
                ? [...data.tags]
                : [],

        quote:
            data.quote ||
            "",

        // 資料夾分組（可選欄位；空字串 = 未分組，舊資料沒有也沒關係）
        folder:
            typeof data.folder === "string"
                ? data.folder.trim()
                : "",

        bio:
            data.bio ||
            "",

        customFields:
            Array.isArray(data.customFields)
                ? [...data.customFields]
                : [],


        // ----------------------------------------------------
        // 座標圖
        // ----------------------------------------------------

        matrixValues:
            data.matrixValues &&
                typeof data.matrixValues === "object"
                ? { ...data.matrixValues }
                : {},


        // ----------------------------------------------------
        // 雷達圖
        // ----------------------------------------------------

        radarValues:
            data.radarValues &&
                typeof data.radarValues === "object"
                ? { ...data.radarValues }
                : {}
    };
}


// ============================================================
// 建立完整 OCData
// ============================================================

function createDefaultOCData() {

    return {

        version: 1,

        // 所有角色
        characters: [],

        // 資料夾清單（備份用；平常存 oc_folders key）
        folders: [],

        // 座標圖、雷達圖等圖表
        charts: [],

        // 角色之間的關係
        relations: [],

        // 團體
        groups: [],

        // 世界時間軸
        timelines: [],

        // 每個角色詳細頁的版面
        pageLayouts: {},

        // 全站設定
        settings: {}
    };
}


// ============================================================
// 範例角色
// ============================================================
//
// 注意：角色名稱故意不使用空格。
// 之後匯入格式也以「不含空格的角色名稱」為前提。
// ============================================================

function getSampleData() {

    return [

        createCharacterData({

            id: "1",

            name: "阿明",

            color: "#7986CB",

            avatar: "",

            fullBodyAvatar: "",

            tags: [],

            quote: "",

            bio: "",

            // 預設先放在座標圖上，方便第一次打開就看得到效果，
            // 之後可以自己拖移或清除。
            matrixValues: {
                "axis_1": 70,
                "axis_2": 65
            },

            radarValues: {}
        }),


        createCharacterData({

            id: "2",

            name: "小美",

            color: "#E57373",

            avatar: "",

            fullBodyAvatar: "",

            tags: [],

            quote: "",

            bio: "",

            matrixValues: {
                "axis_1": 30,
                "axis_2": 35
            },

            radarValues: {}
        })
    ];
}


// ============================================================
// 正規化完整資料
// ============================================================

function normalizeOCData(data) {

    const result =
        createDefaultOCData();


    if (
        !data ||
        typeof data !== "object"
    ) {
        return result;
    }


    result.version =
        Number(data.version) || 1;


    // --------------------------------------------------------
    // 角色
    // --------------------------------------------------------

    result.characters =
        Array.isArray(data.characters)
            ? data.characters.map(
                createCharacterData
            )
            : [];


    // --------------------------------------------------------
    // 資料夾清單
    // --------------------------------------------------------

    result.folders =
        sanitizeFolderList(
            Array.isArray(data.folders)
                ? data.folders
                : []
        );

    result.characters.forEach(char => {
        const folder = getCharacterFolder(char);
        if (folder && !result.folders.includes(folder)) {
            result.folders.push(folder);
        }
    });


    // --------------------------------------------------------
    // 圖表
    // --------------------------------------------------------

    result.charts =
        Array.isArray(data.charts)
            ? data.charts
            : [];


    // --------------------------------------------------------
    // 關係
    // --------------------------------------------------------

    result.relations =
        Array.isArray(data.relations)
            ? data.relations
            : [];


    // --------------------------------------------------------
    // 團體
    // --------------------------------------------------------

    result.groups =
        Array.isArray(data.groups)
            ? data.groups
            : [];


    // --------------------------------------------------------
    // 時間軸
    // --------------------------------------------------------

    result.timelines =
        Array.isArray(data.timelines)
            ? data.timelines
            : [];


    // --------------------------------------------------------
    // 詳細頁版面
    // --------------------------------------------------------

    result.pageLayouts =
        data.pageLayouts &&
            typeof data.pageLayouts === "object"
            ? data.pageLayouts
            : {};


    // --------------------------------------------------------
    // 全站設定
    // --------------------------------------------------------

    result.settings =
        data.settings &&
            typeof data.settings === "object"
            ? data.settings
            : {};


    return result;
}


// ============================================================
// 讀取完整 OCData
// ============================================================

function loadOCData() {

    try {

        const raw =
            localStorage.getItem(
                OC_DATA_KEY
            );


        // 沒有新格式
        // → 嘗試從舊資料轉換

        if (!raw) {
            return migrateOldData();
        }


        const parsed =
            JSON.parse(raw);


        if (
            !parsed ||
            typeof parsed !== "object"
        ) {
            return migrateOldData();
        }


        return normalizeOCData(
            parsed
        );

    } catch (error) {

        console.error(
            "讀取 OC Hub 資料失敗：",
            error
        );

        return migrateOldData();
    }
}


// ============================================================
// 儲存完整 OCData
// ============================================================

function saveOCData(data) {

    try {

        const normalized =
            normalizeOCData(data);


        localStorage.setItem(
            OC_DATA_KEY,
            JSON.stringify(
                normalized
            )
        );


        return true;

    } catch (error) {

        console.error(
            "儲存 OC Hub 資料失敗：",
            error
        );


        alert(
            "儲存失敗！可能是瀏覽器儲存空間已滿。"
        );


        return false;
    }
}


// ============================================================
// 舊資料 → 新資料
// ============================================================

function migrateOldData() {

    const data =
        createDefaultOCData();

    let migrated = false;


    // --------------------------------------------------------
    // 角色
    // --------------------------------------------------------

    try {

        const raw =
            localStorage.getItem(
                "oc_characters"
            );


        if (raw) {

            const parsed =
                JSON.parse(raw);


            if (
                Array.isArray(parsed)
            ) {

                data.characters =
                    parsed.map(
                        createCharacterData
                    );

                migrated = true;
            }
        }

    } catch (error) {

        console.error(
            "轉換舊角色資料失敗：",
            error
        );
    }


    // --------------------------------------------------------
    // 關係
    // --------------------------------------------------------

    try {

        const raw =
            localStorage.getItem(
                "oc_relations"
            );


        if (raw) {

            const parsed =
                JSON.parse(raw);


            if (
                Array.isArray(parsed)
            ) {

                data.relations =
                    parsed;

                migrated = true;
            }
        }

    } catch (error) {

        console.error(
            "轉換舊關係資料失敗：",
            error
        );
    }


    // --------------------------------------------------------
    // 雷達圖
    // --------------------------------------------------------

    try {

        const raw =
            localStorage.getItem(
                "oc_radar_stats"
            );


        if (raw) {

            const parsed =
                JSON.parse(raw);


            if (
                Array.isArray(parsed)
            ) {

                // 暫時放在 settings
                // 等 radar.js 改版後再搬到 charts

                data.settings.radarStats =
                    parsed;

                migrated = true;
            }
        }

    } catch (error) {

        console.error(
            "轉換舊雷達圖資料失敗：",
            error
        );
    }


    // --------------------------------------------------------
    // 關係圖位置
    // --------------------------------------------------------

    try {

        const raw =
            localStorage.getItem(
                "oc_relation_positions"
            );


        if (raw) {

            const parsed =
                JSON.parse(raw);


            if (
                parsed &&
                typeof parsed === "object"
            ) {

                data.settings.relationPositions =
                    parsed;

                migrated = true;
            }
        }

    } catch (error) {

        console.error(
            "轉換舊關係圖位置失敗：",
            error
        );
    }


    // --------------------------------------------------------
    // 座標軸
    // --------------------------------------------------------

    try {

        const raw =
            localStorage.getItem(
                "oc_matrix_axes"
            );


        if (raw) {

            const parsed =
                JSON.parse(raw);


            if (
                Array.isArray(parsed)
            ) {

                // 暫時保留在 settings
                // 等 matrix.js 改成多座標圖後再搬

                data.settings.matrixAxes =
                    parsed;

                migrated = true;
            }
        }

    } catch (error) {

        console.error(
            "轉換舊座標軸資料失敗：",
            error
        );
    }


    // --------------------------------------------------------
    // 完全沒有舊資料
    // → 建立範例角色
    // --------------------------------------------------------

    if (
        !migrated &&
        data.characters.length === 0
    ) {

        data.characters =
            getSampleData();
    }


    // --------------------------------------------------------
    // 儲存新格式
    // --------------------------------------------------------

    saveOCData(data);


    // 同步目前舊格式
    syncLegacyData(data);


    return data;
}


// ============================================================
// 舊格式同步
// ============================================================
//
// 新資料是主資料。
// 舊 localStorage 只是暫時讓舊頁面繼續工作。
// ============================================================

function syncLegacyData(data) {

    try {

        // ----------------------------------------------------
        // 角色
        // ----------------------------------------------------

        localStorage.setItem(
            "oc_characters",
            JSON.stringify(
                data.characters
            )
        );


        // ----------------------------------------------------
        // 關係
        // ----------------------------------------------------

        localStorage.setItem(
            "oc_relations",
            JSON.stringify(
                data.relations
            )
        );


        // ----------------------------------------------------
        // 雷達圖
        // ----------------------------------------------------

        if (
            data.settings &&
            Array.isArray(
                data.settings.radarStats
            )
        ) {

            localStorage.setItem(
                "oc_radar_stats",
                JSON.stringify(
                    data.settings.radarStats
                )
            );
        }


        // ----------------------------------------------------
        // 關係圖位置
        // ----------------------------------------------------

        if (
            data.settings &&
            data.settings.relationPositions &&
            typeof data.settings.relationPositions === "object"
        ) {

            localStorage.setItem(
                "oc_relation_positions",
                JSON.stringify(
                    data.settings.relationPositions
                )
            );
        }


        // ----------------------------------------------------
        // 座標軸
        // ----------------------------------------------------

        if (
            data.settings &&
            Array.isArray(
                data.settings.matrixAxes
            )
        ) {

            localStorage.setItem(
                "oc_matrix_axes",
                JSON.stringify(
                    data.settings.matrixAxes
                )
            );
        }

    } catch (error) {

        console.error(
            "同步舊格式資料失敗：",
            error
        );
    }
}



// ============================================================
// 資料夾分組
// 角色欄位 char.folder = 資料夾名稱字串，空字串/缺失 = 未分組。
// 資料夾清單（含空資料夾）存新 key oc_folders。
// ============================================================

const OC_FOLDERS_KEY = "oc_folders";


function sanitizeFolderList(list) {
    const result = [];
    (Array.isArray(list) ? list : []).forEach(name => {
        const clean = String(name || "").trim();
        if (clean && !result.includes(clean)) {
            result.push(clean);
        }
    });
    return result;
}


function getFolders() {
    try {
        return sanitizeFolderList(
            JSON.parse(localStorage.getItem(OC_FOLDERS_KEY) || "[]")
        );
    } catch (_) {
        return [];
    }
}


function saveFolders(list) {
    try {
        localStorage.setItem(
            OC_FOLDERS_KEY,
            JSON.stringify(sanitizeFolderList(list))
        );
        return true;
    } catch (error) {
        console.error("儲存資料夾清單失敗：", error);
        return false;
    }
}


function ensureFolder(name) {
    const clean = String(name || "").trim();
    if (!clean) return "";
    const list = getFolders();
    if (!list.includes(clean)) {
        list.push(clean);
        saveFolders(list);
    }
    return clean;
}


function getCharacterFolder(char) {
    return char && typeof char.folder === "string"
        ? char.folder.trim()
        : "";
}


// 資料夾清單 ∪ 角色身上出現過的資料夾（舊資料/外部匯入可能只有後者）
function getAllFolderNames(chars) {
    const names = getFolders();
    (Array.isArray(chars) ? chars : getCharacters()).forEach(char => {
        const folder = getCharacterFolder(char);
        if (folder && !names.includes(folder)) {
            names.push(folder);
        }
    });
    return names;
}


// 改名：同步清單與所有角色；新名字已存在就等於合併到那個資料夾。
function renameFolder(oldName, newName) {
    const from = String(oldName || "").trim();
    const to = String(newName || "").trim();
    if (!from || !to || from === to) return false;

    const list = getFolders()
        .map(name => name === from ? to : name);
    if (!list.includes(to)) list.push(to);
    saveFolders(list);

    const chars = getCharacters();
    let changed = false;
    chars.forEach(char => {
        if (getCharacterFolder(char) === from) {
            char.folder = to;
            changed = true;
        }
    });
    if (changed) saveCharacters(chars);
    return true;
}


// 刪除資料夾：角色變未分組，不刪角色。
function deleteFolder(name) {
    const target = String(name || "").trim();
    if (!target) return false;

    saveFolders(getFolders().filter(item => item !== target));

    const chars = getCharacters();
    let changed = false;
    chars.forEach(char => {
        if (getCharacterFolder(char) === target) {
            char.folder = "";
            changed = true;
        }
    });
    if (changed) saveCharacters(chars);
    return true;
}


// 把角色 options 依資料夾分組加進 select（optgroup）。
// 完全沒有資料夾時維持原本的平鋪清單，不改變既有外觀。
function appendCharacterOptionsGrouped(select, chars, nameFn) {
    const list = Array.isArray(chars) ? chars : [];
    const labelOf = typeof nameFn === "function"
        ? nameFn
        : char => char.name || "未命名";
    const folderNames = getAllFolderNames(list);
    const hasGrouped = list.some(char => getCharacterFolder(char));

    const makeOption = char => {
        const option = document.createElement("option");
        option.value = char.id;
        option.textContent = labelOf(char);
        return option;
    };

    if (!hasGrouped) {
        list.forEach(char => select.appendChild(makeOption(char)));
        return;
    }

    folderNames.forEach(folder => {
        const members = list.filter(
            char => getCharacterFolder(char) === folder
        );
        if (members.length === 0) return;
        const group = document.createElement("optgroup");
        group.label = `📁 ${folder}`;
        members.forEach(char => group.appendChild(makeOption(char)));
        select.appendChild(group);
    });

    const ungrouped = list.filter(char => !getCharacterFolder(char));
    if (ungrouped.length > 0) {
        const group = document.createElement("optgroup");
        group.label = "未分組";
        ungrouped.forEach(char => group.appendChild(makeOption(char)));
        select.appendChild(group);
    }
}


// ============================================================
// 取得角色
// ============================================================

function getCharacters() {

    const data =
        loadOCData();


    return data.characters;
}


// ============================================================
// 依 ID 找角色
// ============================================================

function getCharacterById(characterId) {

    const characters =
        getCharacters();


    return characters.find(
        character =>
            String(character.id) ===
            String(characterId)
    ) || null;
}


// ============================================================
// 依名稱找角色
// ============================================================
//
// 目前規則：
// 同名角色視為同一個角色。
// ============================================================

function getCharacterByName(name, characters = null) {

    const list =
        Array.isArray(characters)
            ? characters
            : getCharacters();


    const targetName =
        String(name || "").trim();


    if (!targetName) {
        return null;
    }


    return list.find(
        character =>
            String(character.name || "").trim() ===
            targetName
    ) || null;
}


// ============================================================
// 儲存角色
// ============================================================

function saveCharacters(chars) {

    try {

        const data =
            loadOCData();


        data.characters =
            Array.isArray(chars)
                ? chars.map(
                    createCharacterData
                )
                : [];


        // ----------------------------------------------------
        // 儲存新的完整資料
        // ----------------------------------------------------

        const success =
            saveOCData(data);


        if (!success) {
            return false;
        }


        // ----------------------------------------------------
        // 暫時同步舊格式
        // ----------------------------------------------------

        localStorage.setItem(
            "oc_characters",
            JSON.stringify(
                data.characters
            )
        );


        return true;

    } catch (error) {

        console.error(
            "儲存角色資料失敗：",
            error
        );


        alert(
            "儲存失敗！可能是瀏覽器儲存空間已滿。"
        );


        return false;
    }
}


// ============================================================
// 新增或更新角色
// ============================================================
//
// 這個函式先準備好給之後 matrix.js 等頁面使用。
//
// 規則：
// 1. 名稱相同 → 更新既有角色
// 2. 名稱不同 → 建立新角色
//
// 「同名角色更新數值」真正接到文字匯入時，
// matrix.js 會使用這個函式。
// ============================================================

function upsertCharacterByName(
    characterData,
    characters = null
) {

    const list =
        Array.isArray(characters)
            ? characters
            : getCharacters();


    const incoming =
        createCharacterData(
            characterData
        );


    const existing =
        getCharacterByName(
            incoming.name,
            list
        );


    // --------------------------------------------------------
    // 已存在
    // --------------------------------------------------------

    if (existing) {

        const oldId =
            existing.id;


        Object.assign(
            existing,
            incoming
        );


        // 保留原本 ID
        existing.id =
            oldId;


        return {
            character: existing,
            created: false,
            updated: true
        };
    }


    // --------------------------------------------------------
    // 不存在
    // --------------------------------------------------------

    list.push(
        incoming
    );


    return {
        character: incoming,
        created: true,
        updated: false
    };
}


// ============================================================
// 取得完整資料
// ============================================================

function getOCData() {

    return loadOCData();
}


// ============================================================
// 更新完整資料
// ============================================================

function updateOCData(callback) {

    const data =
        loadOCData();


    if (
        typeof callback === "function"
    ) {

        callback(data);
    }


    return saveOCData(data);
}


// ============================================================
// 清理角色相關資料
// ============================================================
//
// 刪除角色時一次完成所有清理，
// 不再像舊版本一樣反覆 load / save。
// ============================================================

function cleanupCharacterReferences(
    characterIds
) {

    const ids =
        new Set(
            (Array.isArray(characterIds)
                ? characterIds
                : []
            ).map(
                id => String(id)
            )
        );


    if (ids.size === 0) {
        return true;
    }


    try {

        const data =
            loadOCData();


        // ----------------------------------------------------
        // 關係
        // ----------------------------------------------------

        data.relations =
            Array.isArray(data.relations)
                ? data.relations.filter(
                    relation => {

                        if (!relation) {
                            return false;
                        }


                        const from =
                            relation.from != null
                                ? String(relation.from)
                                : "";


                        const to =
                            relation.to != null
                                ? String(relation.to)
                                : "";


                        return (
                            !ids.has(from) &&
                            !ids.has(to)
                        );
                    }
                )
                : [];


        // ----------------------------------------------------
        // 關係圖位置
        // ----------------------------------------------------

        const positions =
            data.settings &&
                data.settings.relationPositions &&
                typeof data.settings.relationPositions === "object"
                ? data.settings.relationPositions
                : {};


        ids.forEach(
            id => {
                delete positions[id];
            }
        );


        data.settings.relationPositions =
            positions;


        // ----------------------------------------------------
        // charts
        // ----------------------------------------------------

        data.charts =
            Array.isArray(data.charts)
                ? data.charts.map(
                    chart => {

                        if (!chart) {
                            return chart;
                        }


                        // characterIds

                        if (
                            Array.isArray(
                                chart.characterIds
                            )
                        ) {

                            chart.characterIds =
                                chart.characterIds.filter(
                                    id =>
                                        !ids.has(
                                            String(id)
                                        )
                                );
                        }


                        // characters object

                        if (
                            chart.characters &&
                            typeof chart.characters === "object" &&
                            !Array.isArray(
                                chart.characters
                            )
                        ) {

                            ids.forEach(
                                id => {
                                    delete chart.characters[id];
                                }
                            );
                        }


                        return chart;
                    }
                )
                : [];


        // ----------------------------------------------------
        // groups
        // ----------------------------------------------------

        data.groups =
            Array.isArray(data.groups)
                ? data.groups.map(
                    group => {

                        if (
                            group &&
                            Array.isArray(
                                group.members
                            )
                        ) {

                            group.members =
                                group.members.filter(
                                    id =>
                                        !ids.has(
                                            String(id)
                                        )
                                );
                        }


                        // 有些新版設計可能會使用
                        // memberIds，順便支援。

                        if (
                            group &&
                            Array.isArray(
                                group.memberIds
                            )
                        ) {

                            group.memberIds =
                                group.memberIds.filter(
                                    id =>
                                        !ids.has(
                                            String(id)
                                        )
                                );
                        }


                        return group;
                    }
                )
                : [];


        // ----------------------------------------------------
        // 時間軸
        // ----------------------------------------------------

        data.timelines =
            Array.isArray(data.timelines)
                ? data.timelines.map(
                    timeline => {

                        if (
                            !timeline ||
                            !Array.isArray(
                                timeline.events
                            )
                        ) {
                            return timeline;
                        }


                        timeline.events =
                            timeline.events.map(
                                event => {

                                    if (
                                        !event
                                    ) {
                                        return event;
                                    }


                                    if (
                                        Array.isArray(
                                            event.characters
                                        )
                                    ) {

                                        event.characters =
                                            event.characters.filter(
                                                id =>
                                                    !ids.has(
                                                        String(id)
                                                    )
                                            );
                                    }


                                    if (
                                        Array.isArray(
                                            event.characterIds
                                        )
                                    ) {

                                        event.characterIds =
                                            event.characterIds.filter(
                                                id =>
                                                    !ids.has(
                                                        String(id)
                                                    )
                                            );
                                    }


                                    return event;
                                }
                            );


                        return timeline;
                    }
                )
                : [];


        // ----------------------------------------------------
        // 儲存一次
        // ----------------------------------------------------

        const success =
            saveOCData(data);


        if (!success) {
            return false;
        }


        // ----------------------------------------------------
        // 同步舊格式
        // ----------------------------------------------------

        syncLegacyData(data);


        return true;

    } catch (error) {

        console.error(
            "清理角色相關資料失敗：",
            error
        );


        return false;
    }
}


// ============================================================
// 重置全部資料
// ============================================================

function resetToDefaultData() {

    const firstConfirmed =
        confirm(
            "確定要清空所有資料，重置為最初開頁狀態嗎？\n\n" +
            "這會刪除你建立的所有自訂角色、座標、關係與雷達圖資料，而且無法復原。\n\n" +
            "還沒備份的話，請先按「取消」，到選單按「備份全部資料」存一份再回來。"
        );

    if (!firstConfirmed) {
        return;
    }

    const secondConfirmed =
        confirm(
            "最後確認：真的要刪除全部資料、回到預設的阿明與小美嗎？"
        );

    if (!secondConfirmed) {
        return;
    }


    // --------------------------------------------------------
    // 新格式
    // --------------------------------------------------------

    localStorage.removeItem(
        OC_DATA_KEY
    );


    // --------------------------------------------------------
    // 舊格式
    // --------------------------------------------------------

    localStorage.removeItem(
        "oc_characters"
    );

    localStorage.removeItem(
        "oc_matrix_axes"
    );

    localStorage.removeItem(
        "oc_relations"
    );

    localStorage.removeItem(
        "oc_radar_stats"
    );

    localStorage.removeItem(
        "oc_relation_positions"
    );

    // 大改版新增的設定（主題選擇保留）
    [
        "oc_matrix_views",
        "oc_matrix_quadrants",
        "oc_matrix_relation_overlay",
        "oc_matrix_zoom",
        "oc_matrix_selected_tags",
        "oc_matrix_tag_match_mode",
        "oc_matrix_show_diagonal",
        "oc_matrix_hidden_characters",
        "oc_matrix_label_positions",
        "oc_folders",
        "oc_matrix_folder_filter"
    ].forEach(key => localStorage.removeItem(key));


    location.reload();
}


// ============================================================
// 匯出完整資料
// ============================================================

function exportOCData() {

    try {

        const data =
            loadOCData();

        // 資料夾清單（含空資料夾）一起備份
        data.folders =
            getAllFolderNames(data.characters);

        const json =
            JSON.stringify(
                data,
                null,
                2
            );


        const blob =
            new Blob(
                [json],
                {
                    type:
                        "application/json"
                }
            );


        const url =
            URL.createObjectURL(
                blob
            );


        const link =
            document.createElement(
                "a"
            );


        link.href =
            url;


        link.download =
            "OC-Hub-backup.json";


        document.body.appendChild(
            link
        );


        link.click();


        link.remove();


        URL.revokeObjectURL(
            url
        );

    } catch (error) {

        console.error(
            "匯出資料失敗：",
            error
        );


        alert(
            "匯出失敗。"
        );
    }
}


// ============================================================
// 匯入完整資料
// ============================================================

function importOCDataFile(
    file,
    onSuccess
) {

    if (!file) {
        return;
    }


    const reader =
        new FileReader();


    reader.onload =
        event => {

            try {

                const parsed =
                    JSON.parse(
                        event.target.result
                    );


                const data =
                    normalizeOCData(
                        parsed
                    );


                const success =
                    saveOCData(data);


                if (!success) {
                    return;
                }

                // 還原資料夾清單（舊備份沒有 folders 時，
                // normalizeOCData 已從角色的 char.folder 推導）
                saveFolders(data.folders);


                // 同步所有目前舊格式

                syncLegacyData(
                    data
                );


                if (
                    typeof onSuccess ===
                    "function"
                ) {

                    onSuccess(
                        data
                    );
                }


            } catch (error) {

                console.error(
                    "匯入資料失敗：",
                    error
                );


                alert(
                    "⚠ 匯入失敗！請確認這是 OC Hub 的 JSON 備份檔。"
                );
            }
        };


    reader.readAsText(file);
}


// ============================================================
// 選單
// ============================================================

function toggleMenu() {

    const menu =
        document.getElementById(
            "dropdownMenu"
        );


    if (menu) {

        menu.classList.toggle(
            "show"
        );
    }
}


// ============================================================
// 點擊其他地方時關閉選單
// ============================================================

window.addEventListener(
    "click",
    event => {

        if (
            !event.target.closest(
                ".menu-dropdown-container"
            )
        ) {

            const menu =
                document.getElementById(
                    "dropdownMenu"
                );


            if (menu) {

                menu.classList.remove(
                    "show"
                );
            }
        }
    }
);

// ============================================================
// 大改版共用功能：主題、toast、全站選單
// 新設定用新 key，不動既有資料 key。
// ============================================================

const OC_THEME_KEY = "oc_hub_theme";

function getCurrentTheme() {
    try {
        return localStorage.getItem(OC_THEME_KEY) === "dark"
            ? "dark"
            : "light";
    } catch (_) {
        return "light";
    }
}

function applyTheme(theme) {
    document.documentElement.dataset.theme =
        theme === "dark" ? "dark" : "light";
}

function toggleTheme() {
    const next =
        getCurrentTheme() === "dark" ? "light" : "dark";
    try {
        localStorage.setItem(OC_THEME_KEY, next);
    } catch (_) { }
    applyTheme(next);
    buildSiteMenu();
    // canvas 畫的圖（雷達/關係）顏色不會自己跟著主題變，切換後重畫。
    if (typeof drawRadarCanvas === "function") drawRadarCanvas();
    if (typeof drawRelationChart === "function") drawRelationChart();
    showToast(next === "dark" ? "已切換深色模式" : "已切換淺色模式");
}

applyTheme(getCurrentTheme());


// ------------------------------------------------------------
// toast 提示（取代成功類 alert）
// ------------------------------------------------------------

let ocToastTimer = null;

function showToast(message) {
    let toast = document.getElementById("ocToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "ocToast";
        toast.className = "oc-toast";
        toast.setAttribute("role", "status");
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(ocToastTimer);
    ocToastTimer = setTimeout(
        () => toast.classList.remove("show"),
        2600
    );
}


// ------------------------------------------------------------
// 全站選單：導航（標示目前頁）＋備份/還原/主題＋危險區分開
// ------------------------------------------------------------

function buildSiteMenu() {
    const menu = document.getElementById("dropdownMenu");
    if (!menu) return;

    const page = (location.pathname.split("/").pop() || "index.html");
    const navItems = [
        ["index.html", "🏠 角色大廳"],
        ["matrix.html", "🧭 雙軸座標圖"],
        ["relation.html", "🕸 角色關係圖"],
        ["radar.html", "📡 能力雷達圖"]
    ];

    menu.innerHTML = "";

    navItems.forEach(([href, label]) => {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        const isCurrent =
            page === href ||
            (href === "index.html" &&
                (page === "" || page === "detail.html"));
        if (isCurrent) {
            link.classList.add("menu-current");
            link.setAttribute("aria-current", "page");
        }
        menu.appendChild(link);
    });

    const divider1 = document.createElement("div");
    divider1.className = "menu-divider";
    menu.appendChild(divider1);

    const backupBtn = document.createElement("button");
    backupBtn.type = "button";
    backupBtn.className = "menu-action";
    backupBtn.textContent = "⬇ 備份全部資料";
    backupBtn.onclick = () => {
        menu.classList.remove("show");
        exportOCData();
        showToast("備份檔已下載");
    };
    menu.appendChild(backupBtn);

    const restoreBtn = document.createElement("button");
    restoreBtn.type = "button";
    restoreBtn.className = "menu-action";
    restoreBtn.textContent = "⬆ 從備份還原";
    restoreBtn.onclick = () => {
        menu.classList.remove("show");
        let input = document.getElementById("ocGlobalBackupInput");
        if (!input) {
            input = document.createElement("input");
            input.id = "ocGlobalBackupInput";
            input.type = "file";
            input.accept = ".json,application/json";
            input.style.display = "none";
            input.onchange = () => handleGlobalBackupImport(input);
            document.body.appendChild(input);
        }
        input.click();
    };
    menu.appendChild(restoreBtn);

    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.className = "menu-action";
    themeBtn.textContent = getCurrentTheme() === "dark"
        ? "☀️ 切換淺色模式"
        : "🌙 切換深色模式";
    themeBtn.onclick = () => toggleTheme();
    menu.appendChild(themeBtn);

    const divider2 = document.createElement("div");
    divider2.className = "menu-divider";
    menu.appendChild(divider2);

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "menu-action menu-danger";
    resetBtn.textContent = "🔄 重置為開頁預設值";
    resetBtn.onclick = () => {
        menu.classList.remove("show");
        resetToDefaultData();
    };
    menu.appendChild(resetBtn);
}

async function handleGlobalBackupImport(input) {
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
        "要用這份備份還原嗎？\n\n" +
        (count === null
            ? "備份內容無法確認角色數量。\n"
            : `備份裡有 ${count} 位角色。\n`) +
        "還原會覆蓋目前瀏覽器裡的全部資料（角色、座標、關係、雷達）。\n" +
        "如果目前資料還沒備份，建議先取消，先備份一份。"
    );
    if (!confirmed) return;

    importOCDataFile(file, () => location.reload());
}

document.addEventListener("DOMContentLoaded", buildSiteMenu);
