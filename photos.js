/* =====================================================================
   📸 照片資料（以後只需要改這裡，或改 Google 試算表！）

   網站讀照片資料的順序：
     1. 先讀「Google 試算表」（下方 SHEET_CSV_URL 有填網址時）
     2. 讀不到（沒填網址、沒網路、試算表格式錯誤…）→ 改用下面的 cosplayPhotos 備用資料
   ⚠️ 只要試算表讀得到，網站就「只用試算表」，下面的備用資料不會顯示。
      兩邊內容可以不一樣，但建議偶爾把試算表的內容同步到這裡，以防萬一。

   =====================================================================
   ▶ 一、用 Google 試算表管理照片（推薦）

     1. 打開 Google 試算表 → 檔案 → 匯入 → 上傳 → 選這個資料夾裡的
        photos-template.csv（裡面已經有目前的作品，可以直接接著編輯）
     2. 第 1 列是欄位名稱，不要刪；之後一列 = 一則作品，
        由上到下的順序 = 網站上顯示的順序
     3. 欄位（標題可寫英文或中文）：
          url   / 照片   ：照片路徑，例如 images/b01.jpg
                           一則有多張照片：用逗號隔開，第一張是封面
                           例：images/b01.jpg, images/b02.jpg, images/b03.jpg
          title / 標題   ：作品標題
          coser / Coser  ：Coser 名字；多位用逗號隔開，例：zxuytnn_, xiaqiancos
          ig    / IG     ：Coser 的 IG（完整網址、@帳號、或只寫帳號都可以）
                           多位時「依 coser 的順序」用逗號隔開；某位沒有 IG 就留空：
                           例：coser 填 小明, 小華, 小美   ig 填 @xiaoming, , @xiaomei
          event / 活動   ：活動名稱（例：FF44、CWT、外拍），沒填會歸到「未分類」
          photographer / 攝影師：沒填會顯示「幽靈小攝影」
        照片欄位留空的那一列不會出現在網站上。
        注意：照片網址裡如果本身有逗號，會被當成兩張照片拆開。
     4. 發布：檔案 → 共用 → 發布到網路 → 選「整份文件」或該工作表、
        格式選「逗號分隔值 (.csv)」→ 發布 → 複製出現的網址
     5. 把網址貼到下面 SHEET_CSV_URL 的引號裡，存檔後上傳到 GitHub
     6. 之後只要改試算表，重新整理網頁就會更新
        （Google 有快取，有時要等幾分鐘才會看到變化）
     ⚠️ 發布到網路後，任何人都看得到這份試算表的內容，不要放私人資料。

   ▶ 二、照片檔案本身
     不論用哪種方式，照片檔都要放在 images 資料夾（並一起上傳到 GitHub），
     或使用完整的網路圖片網址。檔名建議用英文／數字，大小寫要一致。
   ===================================================================== */

// 👇 Google 試算表「發布到網路」的 CSV 網址；留空 "" 就只用下面的備用資料
const SHEET_CSV_URL = "";


/* =====================================================================
   ▶ 三、備用資料（試算表讀不到時才會用）

   一行 = 一則作品，格式：
     { url: "images/xxx.jpg", title: "標題", coser: "名字", ig: "@帳號",
       event: "活動名稱", photographer: "幽靈小攝影" },
   - url   ：一張寫 "images/a.jpg"；多張用 [ ] 包起來：["images/a.jpg", "images/b.jpg"]
   - coser / ig：一位寫字串；多位用 [ ] 依順序對應：
       coser: ["zxuytnn_", "小明"], ig: ["@zxuytnn_", ""]
   - event ：活動名稱，沒寫會歸到「未分類」
   - url 留空 "" 的作品不會顯示
   - 每一行結尾都要有逗號 ,
   ===================================================================== */

const cosplayPhotos = [
  { id: 1,  url: ["images/you02.jpg", "images/a03.jpg","images/a04.jpg","images/a05.jpg"], title: "彩虹社にじさんじ", coser: "zxuytnn_", ig: "https://www.instagram.com/zxuytnn_/", event: "未分類", photographer: "幽靈小攝影" },
  { id: 2,  url: ["images/b01.jpg","images/b02.jpg","images/b03.jpg","images/b04.jpg","images/b05.jpg","images/b06.jpg","images/b07.jpg"], title: "彩虹社にじさんじ", coser: "gray_mond_", ig: "https://www.instagram.com/gray_mond_/", event: "未分類", photographer: "幽靈小攝影" },
  { id: 3, url: ["images/c01.jpg","images/c03.jpg","images/c02.jpg","images/c04.jpg","images/c05.jpg"], title: "彌豆子與善意雙人照", coser: ["zyn._.016", "xiaqiancos"], ig: ["https://www.instagram.com/zyn._.016/", "https://www.instagram.com/xiaqiancos/"], event: "未分類", photographer: "幽靈小攝影" },
  { id: 4,  url: ["images/d01.jpg","images/d02.jpg","images/d03.jpg","images/d04.jpg","images/d05.jpg","images/d06.jpg"], title: "模特兒", coser: "maggie.08.29", ig: "https://www.instagram.com/maggie.08.29/", event: "未分類", photographer: "幽靈小攝影" },
  { id: 13, url: ["images/f01.jpg", "images/f02.jpg"], title: "藍白和風", coser: "", ig: "", event: "未分類", photographer: "幽靈小攝影" },
  { id: 14, url: ["images/e01.jpg", "images/e02.jpg"], title: "黑兔劍士", coser: "9._xie", ig: "https://www.instagram.com/9._xie/", event: "未分類", photographer: "幽靈小攝影" },
  { id: 5,  url: "",    title: "範例角色 05", coser: "範例Coser D", ig: "", event: "未分類", photographer: "幽靈小攝影" },
  { id: 6,  url: "",  title: "範例角色 06", coser: "範例coser B", ig: "@instagram", event: "未分類", photographer: "幽靈小攝影" },
  { id: 7,  url: "", title: "範例角色 07", coser: "範例coser E", ig: "", event: "未分類", photographer: "幽靈小攝影" },
  { id: 8,  url: "", title: "範例角色 08", coser: "範例coser C", ig: "", event: "未分類", photographer: "幽靈小攝影" },
  { id: 9,  url: "", title: "範例角色 09", coser: "範例coser F", ig: "", event: "未分類", photographer: "幽靈小攝影" },
  { id: 10, url: "", title: "範例角色 10", coser: "範例coser D", ig: "", event: "未分類", photographer: "幽靈小攝影" },
  { id: 11, url: "", title: "範例角色 11", coser: "範例coser A", ig: "https://www.instagram.com/instagram/", event: "未分類", photographer: "幽靈小攝影" },
  { id: 12, url: "", title: "範例角色 12", coser: "範例coser E", ig: "", event: "未分類", photographer: "幽靈小攝影" },

  // 👇 新增照片範例（本機照片）：把開頭的 // 刪掉就會生效
  // { id: 13, url: "images/miku01.jpg", title: "初音未來", coser: "小明", ig: "https://www.instagram.com/xiaoming/", event: "FF44", photographer: "幽靈小攝影" },
  // { id: 14, url: ["images/rei01.jpg", "images/rei02.jpg", "images/rei03.jpg"], title: "綾波零", coser: "小明", ig: "@xiaoming", event: "CWT", photographer: "幽靈小攝影" },
];
