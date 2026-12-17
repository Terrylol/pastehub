// ==UserScript==
// @name         PasteHub — Quick Share
// @name:zh-CN   PasteHub · 划词发送与跨设备剪贴板
// @name:zh-TW   PasteHub 跨裝置剪貼簿
// @description  Review and send selected text, links or images to PasteHub. Receive by QR or code. Alt+Shift+U.
// @description:zh-CN  划词后确认发送文字、链接或图片到 PasteHub，扫码或用取件码接收。Alt+Shift+U。
// @description:zh-TW  選取後確認傳送文字、連結或圖片到 PasteHub，掃碼或輸入取件碼接收。
// @description:ja  選択したテキスト、リンク、画像を確認して送信。QR またはコードで受け取り。
// @description:ko  선택한 텍스트, 링크, 이미지를 확인 후 전송하고 QR 또는 코드로 받으세요.
// @description:es  Revisa y envía texto, enlaces o imágenes. Recibe con un QR o código.
// @description:fr  Vérifiez et envoyez du texte, des liens ou des images. Réception par QR ou code.
// @description:de  Text, Links oder Bilder prüfen und senden. Empfang per QR- oder Abholcode.
// @description:pt  Confira e envie textos, links ou imagens. Receba por QR ou código.
// @description:ru  Проверяйте и отправляйте текст, ссылки или изображения. Получайте по QR или коду.
// @description:vi  Kiểm tra và gửi văn bản, liên kết hoặc ảnh. Nhận bằng mã QR hoặc mã lấy.
// @description:id  Periksa lalu kirim teks, tautan atau gambar. Terima lewat QR atau kode.
// @namespace    https://www.defu5.top/
// @version      1.0.1
// @author       Terrylol
// @license      MIT
// @homepageURL  https://www.defu5.top/
// @supportURL   https://github.com/Terrylol/pastehub/issues
// @match        https://*/*
// @match        http://*/*
// @exclude      https://www.defu5.top/*
// @noframes
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_setClipboard
// @grant        GM_openInTab
// @connect      www.defu5.top
// @require      https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js#sha256=18ae399f81182bc9de916e9c77b195df20cc58d6f2d55a62b085a299f1bf1780
// ==/UserScript==

(function () {
  "use strict";
  const messages = {
    en: {
      navSend: "Send",
      navReceive: "Pick up",
      editorPlaceholder: "Paste text, an image or a link…",
      previewAlt: "Image to send",
      removeImage: "Remove image",
      currentPage: "↗ Current page",
      addImage: "＋ Image",
      onceOnly: "One pickup only",
      validFor: "Valid for 10 minutes",
      sendNow: "Send now →",
      uploadNotice:
        "Content is uploaded to the PasteHub server after you confirm. Not end-to-end encrypted.",
      qrAlt: "Pickup QR code",
      copyCode: "Copy pickup code",
      copyLink: "Copy link",
      sendAgain: "Send another",
      pickupHeading: "Enter the 6-character code",
      openPickup: "Open pickup page →",
      pickupNotice:
        "View the content on the PasteHub website. No sign-in needed.",
      openSite: "Open website ↗",
      menuSend: "Send with PasteHub…",
      errImageType: "Choose a PNG, JPEG or WebP image under 10 MB",
      statusWorking: "Working, please keep this open…",
      errInvalid: "Code is invalid or expired",
      errGone: "This transfer is no longer available",
      errRate: "Too many requests — try again later",
      errInput: "Please check your input",
      errTooLarge: "Content is too large",
      errGeneric: "Something failed — check your network and try again",
      errCopy: "Copy failed — copy the code manually",
      copied: "Copied",
      expires: "Scan to pick up · expires $1",
      expiresOnce: "One pickup only",
      expiredNotice: "The pickup code has expired",
      selection: "Selection button",
    },
    zh: {
      navSend: "发送",
      navReceive: "取件",
      editorPlaceholder: "粘贴文字、图片或链接…",
      previewAlt: "待发送图片",
      removeImage: "移除图片",
      currentPage: "↗ 当前网页",
      addImage: "＋ 图片",
      onceOnly: "仅可提取一次",
      validFor: "10 分钟有效",
      sendNow: "立即发送 →",
      uploadNotice: "确认后上传到 PasteHub 服务器，非端到端加密。",
      qrAlt: "取件二维码",
      copyCode: "复制取件码",
      copyLink: "复制链接",
      sendAgain: "继续发送",
      pickupHeading: "输入 6 位取件码",
      openPickup: "打开取件页 →",
      pickupNotice: "在 PasteHub 官网查看内容，无需登录。",
      openSite: "打开官网 ↗",
      menuSend: "用 PasteHub 发送…",
      errImageType: "请选择 10 MB 内的 PNG、JPEG 或 WebP",
      statusWorking: "处理中，请勿关闭…",
      errInvalid: "取件码无效或已过期",
      errGone: "已失效",
      errRate: "操作频繁，请稍后再试",
      errInput: "请检查输入内容",
      errTooLarge: "内容过大",
      errGeneric: "操作失败，请检查网络后重试",
      errCopy: "复制失败，请手动复制取件码",
      copied: "已复制",
      expires: "扫码取件 · $1 到期",
      expiresOnce: "仅限一次",
      expiredNotice: "取件码已到期",
      selection: "划词按钮",
    },
    "zh-TW": {
      navSend: "發送",
      navReceive: "取件",
      editorPlaceholder: "貼上文字、圖片或連結…",
      previewAlt: "待傳送圖片",
      removeImage: "移除圖片",
      currentPage: "↗ 目前網頁",
      addImage: "＋ 圖片",
      onceOnly: "僅可提取一次",
      validFor: "10 分鐘有效",
      sendNow: "立即發送 →",
      uploadNotice: "確認後上傳到 PasteHub 伺服器，非端到端加密。",
      qrAlt: "取件 QR 碼",
      copyCode: "複製取件碼",
      copyLink: "複製連結",
      sendAgain: "繼續發送",
      pickupHeading: "輸入 6 位取件碼",
      openPickup: "開啟取件頁 →",
      pickupNotice: "在 PasteHub 官網查看內容，無需登入。",
      openSite: "開啟官網 ↗",
      menuSend: "用 PasteHub 發送…",
      errImageType: "請選擇 10 MB 內的 PNG、JPEG 或 WebP",
      statusWorking: "處理中，請勿關閉…",
      errInvalid: "取件碼無效或已過期",
      errGone: "已失效",
      errRate: "操作頻繁，請稍後再試",
      errInput: "請檢查輸入內容",
      errTooLarge: "內容過大",
      errGeneric: "操作失敗，請檢查網路後再試",
      errCopy: "複製失敗，請手動複製取件碼",
      copied: "已複製",
      expires: "掃碼取件 · $1 到期",
      expiresOnce: "僅限一次",
      expiredNotice: "取件碼已到期",
      selection: "劃詞按鈕",
    },
    ja: {
      navSend: "送信",
      navReceive: "受取",
      editorPlaceholder: "テキスト・画像・リンクを貼り付け…",
      previewAlt: "送信する画像",
      removeImage: "画像を削除",
      currentPage: "↗ 現在のページ",
      addImage: "＋ 画像",
      onceOnly: "一度だけ取得可能",
      validFor: "10分間有効",
      sendNow: "今すぐ送信 →",
      uploadNotice:
        "確認後、PasteHub のサーバーへアップロードされます。エンドツーエンド暗号化ではありません。",
      qrAlt: "受取 QR コード",
      copyCode: "受取コードをコピー",
      copyLink: "リンクをコピー",
      sendAgain: "続けて送信",
      pickupHeading: "6桁の受取コードを入力",
      openPickup: "受取ページを開く →",
      pickupNotice:
        "PasteHub のサイトで内容を確認できます。ログインは不要です。",
      openSite: "サイトを開く ↗",
      menuSend: "PasteHub で送信…",
      errImageType: "10 MB 以下の PNG・JPEG・WebP 画像を選んでください",
      statusWorking: "処理中です。閉じないでください…",
      errInvalid: "受取コードが無効か、期限切れです",
      errGone: "この転送は無効になりました",
      errRate: "操作が頻繁すぎます。しばらくしてから試してください",
      errInput: "入力内容を確認してください",
      errTooLarge: "コンテンツが大きすぎます",
      errGeneric: "失敗しました。ネットワークを確認して再試行してください",
      errCopy: "コピーに失敗しました。受取コードを手動でコピーしてください",
      copied: "コピーしました",
      expires: "スキャンして受取 · 有効期限 $1",
      expiresOnce: "一度だけ取得可能",
      expiredNotice: "受取コードの有効期限が切れました",
      selection: "選択ボタン",
    },
    ko: {
      navSend: "보내기",
      navReceive: "받기",
      editorPlaceholder: "텍스트, 이미지 또는 링크를 붙여넣으세요…",
      previewAlt: "보낼 이미지",
      removeImage: "이미지 삭제",
      currentPage: "↗ 현재 페이지",
      addImage: "＋ 이미지",
      onceOnly: "한 번만 받기",
      validFor: "10분 동안 유효",
      sendNow: "지금 보내기 →",
      uploadNotice:
        "확인 후 PasteHub 서버로 업로드됩니다. 종단 간 암호화는 아닙니다.",
      qrAlt: "수령 QR 코드",
      copyCode: "수령 코드 복사",
      copyLink: "링크 복사",
      sendAgain: "계속 보내기",
      pickupHeading: "6자리 수령 코드 입력",
      openPickup: "수령 페이지 열기 →",
      pickupNotice:
        "PasteHub 사이트에서 내용을 확인하세요. 로그인이 필요 없습니다.",
      openSite: "웹사이트 열기 ↗",
      menuSend: "PasteHub로 보내기…",
      errImageType: "10 MB 이하의 PNG, JPEG, WebP 이미지를 선택하세요",
      statusWorking: "처리 중입니다. 창을 닫지 마세요…",
      errInvalid: "수령 코드가 잘못되었거나 만료되었습니다",
      errGone: "이 전송은 더 이상 사용할 수 없습니다",
      errRate: "요청이 너무 많습니다. 잠시 후 다시 시도하세요",
      errInput: "입력 내용을 확인하세요",
      errTooLarge: "내용이 너무 큽니다",
      errGeneric: "실패했습니다. 네트워크를 확인한 뒤 다시 시도하세요",
      errCopy: "복사하지 못했습니다. 코드를 직접 복사하세요",
      copied: "복사됨",
      expires: "스캔해서 받기 · 만료 $1",
      expiresOnce: "한 번만 받기",
      expiredNotice: "수령 코드가 만료되었습니다",
      selection: "선택 버튼",
    },
    es: {
      navSend: "Enviar",
      navReceive: "Recibir",
      editorPlaceholder: "Pega texto, una imagen o un enlace…",
      previewAlt: "Imagen para enviar",
      removeImage: "Quitar imagen",
      currentPage: "↗ Página actual",
      addImage: "＋ Imagen",
      onceOnly: "Una sola descarga",
      validFor: "Válido 10 minutos",
      sendNow: "Enviar ahora →",
      uploadNotice:
        "El contenido se sube al servidor de PasteHub tras confirmar. No es cifrado de extremo a extremo.",
      qrAlt: "Código QR de recogida",
      copyCode: "Copiar código",
      copyLink: "Copiar enlace",
      sendAgain: "Enviar otro",
      pickupHeading: "Introduce el código de 6 caracteres",
      openPickup: "Abrir página de recogida →",
      pickupNotice:
        "Consulta el contenido en el sitio de PasteHub. Sin iniciar sesión.",
      openSite: "Abrir sitio web ↗",
      menuSend: "Enviar con PasteHub…",
      errImageType: "Elige una imagen PNG, JPEG o WebP de menos de 10 MB",
      statusWorking: "Procesando, no cierres esto…",
      errInvalid: "El código no es válido o ha caducado",
      errGone: "Esta transferencia ya no está disponible",
      errRate: "Demasiadas solicitudes; inténtalo más tarde",
      errInput: "Revisa lo que has introducido",
      errTooLarge: "El contenido es demasiado grande",
      errGeneric: "Ha fallado; comprueba tu red e inténtalo de nuevo",
      errCopy: "No se pudo copiar; copia el código a mano",
      copied: "Copiado",
      expires: "Escanea para recoger · caduca a las $1",
      expiresOnce: "Una sola descarga",
      expiredNotice: "El código de recogida ha caducado",
      selection: "Botón de selección",
    },
    fr: {
      navSend: "Envoyer",
      navReceive: "Récupérer",
      editorPlaceholder: "Collez du texte, une image ou un lien…",
      previewAlt: "Image à envoyer",
      removeImage: "Retirer l'image",
      currentPage: "↗ Page actuelle",
      addImage: "＋ Image",
      onceOnly: "Récupération unique",
      validFor: "Valable 10 minutes",
      sendNow: "Envoyer →",
      uploadNotice:
        "Le contenu est envoyé au serveur PasteHub après confirmation. Ce n’est pas chiffré de bout en bout.",
      qrAlt: "QR code de récupération",
      copyCode: "Copier le code",
      copyLink: "Copier le lien",
      sendAgain: "Envoyer un autre",
      pickupHeading: "Saisissez le code à 6 caractères",
      openPickup: "Ouvrir la page de récupération →",
      pickupNotice:
        "Consultez le contenu sur le site PasteHub. Aucune connexion requise.",
      openSite: "Ouvrir le site ↗",
      menuSend: "Envoyer avec PasteHub…",
      errImageType: "Choisissez une image PNG, JPEG ou WebP de moins de 10 Mo",
      statusWorking: "Traitement en cours, ne fermez pas…",
      errInvalid: "Code invalide ou expiré",
      errGone: "Ce transfert n'est plus disponible",
      errRate: "Trop de requêtes, réessayez plus tard",
      errInput: "Vérifiez votre saisie",
      errTooLarge: "Contenu trop volumineux",
      errGeneric: "Échec, vérifiez votre réseau puis réessayez",
      errCopy: "Échec de la copie, copiez le code manuellement",
      copied: "Copié",
      expires: "Scannez pour récupérer · expire à $1",
      expiresOnce: "Récupération unique",
      expiredNotice: "Le code de récupération a expiré",
      selection: "Bouton de sélection",
    },
    de: {
      navSend: "Senden",
      navReceive: "Abholen",
      editorPlaceholder: "Text, Bild oder Link einfügen…",
      previewAlt: "Zu sendendes Bild",
      removeImage: "Bild entfernen",
      currentPage: "↗ Aktuelle Seite",
      addImage: "＋ Bild",
      onceOnly: "Nur einmal abholbar",
      validFor: "10 Minuten gültig",
      sendNow: "Jetzt senden →",
      uploadNotice:
        "Inhalte werden nach dem Bestätigen auf den PasteHub-Server hochgeladen. Keine Ende-zu-Ende-Verschlüsselung.",
      qrAlt: "Abhol-QR-Code",
      copyCode: "Abholcode kopieren",
      copyLink: "Link kopieren",
      sendAgain: "Weiter senden",
      pickupHeading: "6-stelligen Abholcode eingeben",
      openPickup: "Abholseite öffnen →",
      pickupNotice:
        "Inhalt auf der PasteHub-Website ansehen. Keine Anmeldung nötig.",
      openSite: "Website öffnen ↗",
      menuSend: "Mit PasteHub senden…",
      errImageType: "Wähle ein PNG-, JPEG- oder WebP-Bild unter 10 MB",
      statusWorking: "Wird verarbeitet, bitte nicht schließen…",
      errInvalid: "Code ungültig oder abgelaufen",
      errGone: "Diese Übertragung ist nicht mehr verfügbar",
      errRate: "Zu viele Anfragen, bitte später erneut versuchen",
      errInput: "Bitte Eingabe prüfen",
      errTooLarge: "Inhalt ist zu groß",
      errGeneric: "Fehlgeschlagen – bitte Netzwerk prüfen und erneut versuchen",
      errCopy: "Kopieren fehlgeschlagen – bitte Code manuell kopieren",
      copied: "Kopiert",
      expires: "Zum Abholen scannen · läuft um $1 ab",
      expiresOnce: "Nur einmal abholbar",
      expiredNotice: "Der Abholcode ist abgelaufen",
      selection: "Auswahlknopf",
    },
    pt: {
      navSend: "Enviar",
      navReceive: "Receber",
      editorPlaceholder: "Cole texto, uma imagem ou um link…",
      previewAlt: "Imagem para enviar",
      removeImage: "Remover imagem",
      currentPage: "↗ Página atual",
      addImage: "＋ Imagem",
      onceOnly: "Receber uma única vez",
      validFor: "Válido por 10 minutos",
      sendNow: "Enviar agora →",
      uploadNotice:
        "O conteúdo é enviado ao servidor do PasteHub após a confirmação. Não há criptografia ponta a ponta.",
      qrAlt: "QR code de recebimento",
      copyCode: "Copiar código",
      copyLink: "Copiar link",
      sendAgain: "Enviar outro",
      pickupHeading: "Digite o código de 6 caracteres",
      openPickup: "Abrir página de recebimento →",
      pickupNotice: "Veja o conteúdo no site do PasteHub. Sem login.",
      openSite: "Abrir site ↗",
      menuSend: "Enviar com o PasteHub…",
      errImageType: "Escolha uma imagem PNG, JPEG ou WebP com menos de 10 MB",
      statusWorking: "Processando, não feche…",
      errInvalid: "Código inválido ou expirado",
      errGone: "Esta transferência não está mais disponível",
      errRate: "Muitas solicitações; tente novamente mais tarde",
      errInput: "Verifique o que você digitou",
      errTooLarge: "Conteúdo muito grande",
      errGeneric: "Falhou; verifique sua conexão e tente de novo",
      errCopy: "Falha ao copiar; copie o código manualmente",
      copied: "Copiado",
      expires: "Escaneie para receber · expira às $1",
      expiresOnce: "Receber uma única vez",
      expiredNotice: "O código de recebimento expirou",
      selection: "Botão de seleção",
    },
    ru: {
      navSend: "Отправить",
      navReceive: "Забрать",
      editorPlaceholder: "Вставьте текст, изображение или ссылку…",
      previewAlt: "Изображение для отправки",
      removeImage: "Убрать изображение",
      currentPage: "↗ Текущая страница",
      addImage: "＋ Изображение",
      onceOnly: "Забрать только один раз",
      validFor: "Действует 10 минут",
      sendNow: "Отправить →",
      uploadNotice:
        "После подтверждения содержимое загружается на сервер PasteHub. Это не сквозное шифрование.",
      qrAlt: "QR-код для получения",
      copyCode: "Копировать код",
      copyLink: "Копировать ссылку",
      sendAgain: "Отправить ещё",
      pickupHeading: "Введите 6-значный код",
      openPickup: "Открыть страницу получения →",
      pickupNotice: "Посмотрите содержимое на сайте PasteHub. Вход не нужен.",
      openSite: "Открыть сайт ↗",
      menuSend: "Отправить через PasteHub…",
      errImageType: "Выберите изображение PNG, JPEG или WebP меньше 10 МБ",
      statusWorking: "Обработка, не закрывайте окно…",
      errInvalid: "Код недействителен или истёк",
      errGone: "Эта передача больше недоступна",
      errRate: "Слишком много запросов, попробуйте позже",
      errInput: "Проверьте введённые данные",
      errTooLarge: "Содержимое слишком большое",
      errGeneric: "Сбой, проверьте сеть и повторите",
      errCopy: "Не удалось скопировать — скопируйте код вручную",
      copied: "Скопировано",
      expires: "Отсканируйте, чтобы забрать · до $1",
      expiresOnce: "Забрать только один раз",
      expiredNotice: "Срок действия кода истёк",
      selection: "Кнопка выделения",
    },
    vi: {
      navSend: "Gửi",
      navReceive: "Nhận",
      editorPlaceholder: "Dán văn bản, hình ảnh hoặc liên kết…",
      previewAlt: "Hình ảnh cần gửi",
      removeImage: "Bỏ hình ảnh",
      currentPage: "↗ Trang hiện tại",
      addImage: "＋ Hình ảnh",
      onceOnly: "Chỉ nhận được một lần",
      validFor: "Hiệu lực 10 phút",
      sendNow: "Gửi ngay →",
      uploadNotice:
        "Sau khi xác nhận, nội dung được tải lên máy chủ PasteHub. Không mã hóa đầu cuối.",
      qrAlt: "Mã QR nhận",
      copyCode: "Sao chép mã nhận",
      copyLink: "Sao chép liên kết",
      sendAgain: "Gửi tiếp",
      pickupHeading: "Nhập mã 6 ký tự",
      openPickup: "Mở trang nhận →",
      pickupNotice: "Xem nội dung trên trang PasteHub. Không cần đăng nhập.",
      openSite: "Mở trang web ↗",
      menuSend: "Gửi bằng PasteHub…",
      errImageType: "Chọn ảnh PNG, JPEG hoặc WebP nhỏ hơn 10 MB",
      statusWorking: "Đang xử lý, đừng đóng…",
      errInvalid: "Mã không hợp lệ hoặc đã hết hạn",
      errGone: "Nội dung chuyển này không còn khả dụng",
      errRate: "Quá nhiều yêu cầu, hãy thử lại sau",
      errInput: "Vui lòng kiểm tra nội dung đã nhập",
      errTooLarge: "Nội dung quá lớn",
      errGeneric: "Thất bại, hãy kiểm tra mạng rồi thử lại",
      errCopy: "Sao chép thất bại, hãy tự sao chép mã",
      copied: "Đã sao chép",
      expires: "Quét mã để nhận · hết hạn lúc $1",
      expiresOnce: "Chỉ nhận được một lần",
      expiredNotice: "Mã nhận đã hết hạn",
      selection: "Nút chọn văn bản",
    },
    id: {
      navSend: "Kirim",
      navReceive: "Ambil",
      editorPlaceholder: "Tempel teks, gambar, atau tautan…",
      previewAlt: "Gambar yang akan dikirim",
      removeImage: "Hapus gambar",
      currentPage: "↗ Halaman saat ini",
      addImage: "＋ Gambar",
      onceOnly: "Hanya bisa diambil sekali",
      validFor: "Berlaku 10 menit",
      sendNow: "Kirim sekarang →",
      uploadNotice:
        "Konten diunggah ke server PasteHub setelah Anda mengonfirmasi. Bukan enkripsi ujung ke ujung.",
      qrAlt: "Kode QR pengambilan",
      copyCode: "Salin kode pengambilan",
      copyLink: "Salin tautan",
      sendAgain: "Kirim lagi",
      pickupHeading: "Masukkan kode 6 karakter",
      openPickup: "Buka halaman pengambilan →",
      pickupNotice: "Lihat kontennya di situs PasteHub. Tanpa akun.",
      openSite: "Buka situs ↗",
      menuSend: "Kirim dengan PasteHub…",
      errImageType: "Pilih gambar PNG, JPEG, atau WebP di bawah 10 MB",
      statusWorking: "Memproses, jangan tutup…",
      errInvalid: "Kode tidak valid atau sudah kedaluwarsa",
      errGone: "Transfer ini sudah tidak tersedia",
      errRate: "Terlalu banyak permintaan, coba lagi nanti",
      errInput: "Periksa kembali isian Anda",
      errTooLarge: "Konten terlalu besar",
      errGeneric: "Gagal, periksa jaringan lalu coba lagi",
      errCopy: "Gagal menyalin, salin kode secara manual",
      copied: "Tersalin",
      expires: "Pindai untuk mengambil · berakhir pukul $1",
      expiresOnce: "Hanya bisa diambil sekali",
      expiredNotice: "Kode pengambilan sudah kedaluwarsa",
      selection: "Tombol seleksi",
    },
  };
  const site = "https://www.defu5.top";
  const language = navigator.language.toLowerCase();
  const key = /^zh-(tw|hk|mo|hant)/.test(language)
    ? "zh-TW"
    : language.split("-")[0];
  const t = messages[key] || messages.en;
  const host = document.createElement("div");
  host.style.cssText =
    "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important";
  const root = host.attachShadow({ mode: "open" });
  function add(parent, tag, label = "") {
    const el = document.createElement(tag);
    el.textContent = label;
    parent.append(el);
    return el;
  }
  function button(parent, title, fn) {
    const b = add(parent, "button", title);
    b.type = "button";
    b.onclick = (e) => {
      if (e.isTrusted) fn();
    };
    return b;
  }
  add(
    root,
    "style",
    `*{box-sizing:border-box;font:14px/1.45 system-ui,sans-serif;color:#193359} [hidden]{display:none!important}section,.chip{position:fixed;pointer-events:auto;background:white;border:1px solid #dae6f6;box-shadow:0 18px 54px #10274736;border-radius:18px}section{top:50%;left:50%;transform:translate(-50%,-50%);padding:19px;width:min(380px,95vw);max-height:92vh;overflow:auto;overscroll-behavior:contain}header,.row{display:flex;gap:6px;align-items:center;justify-content:space-between}header{font:bold 19px system-ui;margin-bottom:12px}button{padding:10px 12px;border:none;border-radius:10px;cursor:pointer;background:#eef4ff;color:#2057bb;font-weight:600;overflow-wrap:anywhere}button:hover{filter:brightness(.94)}button:disabled{opacity:.6;cursor:wait}.main,.chip{background:#205edf;color:white}.main{width:100%;margin-top:10px}.chip{font-size:13px;padding:7px 12px}textarea,input[type=text]{width:100%;padding:12px;border-radius:10px;border:1px solid #cfdaec;margin:10px 0;resize:vertical;font-size:16px}input[type=text],strong{display:block;text-align:center;letter-spacing:5px;text-transform:uppercase;font:700 24px monospace}label{display:flex;align-items:center;gap:5px;padding:8px 0;cursor:pointer}input[type=checkbox]{accent-color:#205edf}small,output{display:block;color:#586d88;font-size:12px;margin:7px 0;text-align:center}output{color:#ab3d20}img{display:block;max-height:190px;max-width:100%;margin:0 auto 10px}footer{margin-top:12px;border-top:1px solid #e0e7f1;padding-top:8px}footer label{font-size:12px}a{color:#2057bb}div{text-align:center}`,
  );
  const panel = add(root, "section");
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "PasteHub");
  const header = add(panel, "header", "PasteHub");
  const close = button(header, "×", hide);
  const tabs = add(panel, "div");
  tabs.className = "row";
  button(tabs, t.navSend, () => view(editor));
  button(tabs, t.navReceive, () => view(receive));
  const editor = add(panel, "div"),
    receive = add(panel, "div"),
    result = add(panel, "div");
  const text = add(editor, "textarea");
  text.rows = 5;
  text.maxLength = 10000;
  text.placeholder = t.editorPlaceholder;
  const preview = add(editor, "img");
  preview.hidden = true;
  preview.alt = t.previewAlt;
  const file = add(editor, "input");
  file.type = "file";
  file.accept = "image/png,image/jpeg,image/webp";
  file.hidden = true;
  const tools = add(editor, "div");
  tools.className = "row";
  button(tools, t.currentPage, () => {
    setPicture(null);
    text.value = location.href;
  });
  button(tools, t.addImage, () => file.click());
  const clear = button(tools, t.removeImage, () => setPicture(null));
  clear.hidden = true;
  function check(parent, label, value) {
    const l = add(parent, "label");
    const box = add(l, "input");
    box.type = "checkbox";
    box.checked = value;
    l.append(label);
    return box;
  }
  const once = check(editor, t.onceOnly, false);
  add(editor, "small", t.validFor + " · " + t.uploadNotice);
  button(editor, t.sendNow, () => task(send)).className = "main";
  add(receive, "p", t.pickupHeading);
  const pin = add(receive, "input");
  pin.type = "text";
  pin.maxLength = 12;
  pin.autocomplete = "off";
  button(receive, t.openPickup, () => task(pickup)).className = "main";
  add(receive, "small", t.pickupNotice);
  const status = add(panel, "output");
  status.setAttribute("role", "status");
  const foot = add(panel, "footer");
  foot.className = "row";
  const enabled = check(foot, t.selection, GM_getValue("selection", true));
  enabled.onchange = () => GM_setValue("selection", enabled.checked);
  const link = add(foot, "a", t.openSite);
  link.href = site + "/" + (messages[key] ? key : "en") + "/";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const chip = button(root, "↗ PasteHub", () =>
    show(getSelection()?.toString() || ""),
  );
  chip.hidden = true;
  chip.className = "chip";
  chip.onmousedown = (e) => e.preventDefault();
  let picture = null,
    busy = false,
    expiry;
  function setPicture(f) {
    if (
      f &&
      (!["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
        f.size > 10485760)
    ) {
      status.textContent = t.errImageType;
      return;
    }
    if (picture) URL.revokeObjectURL(preview.src);
    picture = f;
    file.value = "";
    preview.hidden = clear.hidden = !f;
    text.hidden = !!f;
    if (f) preview.src = URL.createObjectURL(f);
    else preview.removeAttribute("src");
    status.textContent = "";
  }
  file.onchange = () => setPicture(file.files[0]);
  text.onpaste = (e) => {
    e.stopPropagation();
    const f = e.clipboardData?.files[0];
    if (f) {
      e.preventDefault();
      setPicture(f);
    }
  };
  function view(el) {
    for (const v of [editor, receive, result]) v.hidden = v !== el;
    status.textContent = "";
    if (el === editor && !picture) text.focus();
    if (el === receive) pin.focus();
  }
  function show(value = "") {
    if (busy) return;
    chip.hidden = true;
    if (!host.isConnected) document.documentElement.append(host);
    panel.hidden = false;
    if (value) {
      setPicture(null);
      text.value = value;
    }
    view(editor);
  }
  function hide() {
    if (busy) return;
    chip.hidden = panel.hidden = true;
    text.value = pin.value = "";
    once.checked = false;
    setPicture(null);
    result.replaceChildren();
    clearTimeout(expiry);
    host.remove();
  }
  function dismissChip() {
    chip.hidden = true;
    if (panel.hidden) host.remove();
  }
  document.addEventListener("mouseup", (e) => {
    if (
      !e.isTrusted ||
      !enabled.checked ||
      e.button ||
      !panel.hidden ||
      e.target === host ||
      e.target.closest?.("input,textarea,[contenteditable]")
    )
      return;
    const selection = getSelection();
    if (
      !selection?.rangeCount ||
      selection.isCollapsed ||
      !selection.toString().trim()
    )
      return;
    document.documentElement.append(host);
    chip.hidden = false;
    chip.style.left =
      Math.max(5, Math.min(innerWidth - 124, e.clientX + 5)) + "px";
    chip.style.top =
      Math.max(5, Math.min(innerHeight - 44, e.clientY + 12)) + "px";
  });
  document.addEventListener("mousedown", (e) => {
    if (e.target !== host) dismissChip();
  });
  window.addEventListener("scroll", dismissChip, { passive: true });
  GM_registerMenuCommand("PasteHub · Alt+Shift+U", () => show());
  document.addEventListener("keydown", (e) => {
    if (
      e.isTrusted &&
      !e.repeat &&
      e.altKey &&
      e.shiftKey &&
      e.code === "KeyU"
    ) {
      e.preventDefault();
      if (panel.hidden) show();
      else hide();
    }
  });
  for (const event of [
    "keydown",
    "keyup",
    "keypress",
    "input",
    "copy",
    "cut",
    "paste",
  ])
    panel.addEventListener(event, (e) => {
      e.stopPropagation();
      if (event === "keydown" && e.isTrusted && e.key === "Escape") hide();
    });
  function request(url, method, data, type) {
    return new Promise((resolve, reject) => {
      if (new URL(url).origin !== site) return reject(400);
      GM_xmlhttpRequest({
        url,
        method,
        anonymous: true,
        redirect: "error",
        timeout: 45000,
        headers: type ? { "Content-Type": type } : {},
        data,
        onload: (r) => {
          if (r.status < 200 || r.status >= 300) return reject(r.status);
          try {
            resolve(method === "PUT" ? null : JSON.parse(r.responseText));
          } catch {
            reject(500);
          }
        },
        onerror: () => reject(500),
        ontimeout: () => reject(500),
        onabort: () => reject(500),
      });
    });
  }
  function api(path, data) {
    return request(
      site + "/api/v1/transfers/" + path,
      data ? "POST" : "GET",
      data && JSON.stringify(data),
      data && "application/json",
    );
  }
  async function task(action) {
    if (busy) return;
    busy = true;
    status.textContent = t.statusWorking;
    const inputs = panel.querySelectorAll("button,textarea,input");
    inputs.forEach((el) => (el.disabled = true));
    try {
      await action();
      status.textContent = "";
    } catch (e) {
      status.textContent =
        {
          400: t.errInput,
          404: t.errInvalid,
          410: t.errGone,
          429: t.errRate,
          413: t.errTooLarge,
        }[e] || t.errGeneric;
    } finally {
      busy = false;
      inputs.forEach((el) => (el.disabled = false));
    }
  }
  function copy(value) {
    try {
      GM_setClipboard(value, "text");
      status.textContent = t.copied;
    } catch {
      status.textContent = t.errCopy;
    }
  }
  async function send() {
    let r;
    const single = once.checked;
    if (picture) {
      const { id, uploadUrl, uploadToken } = await api("image/init", {
        sizeBytes: picture.size,
        mimeType: picture.type,
        once: single,
      });
      await request(
        uploadUrl,
        "PUT",
        await picture.arrayBuffer(),
        picture.type,
      );
      r = await api("image/complete", { id, uploadToken });
    } else {
      if (!text.value.trim() || text.value.length > 10000) throw 400;
      r = await api("text", { content: text.value, once: single });
    }
    const url = site + "/t/" + encodeURIComponent(r.id);
    clearTimeout(expiry);
    result.replaceChildren();
    text.value = "";
    setPicture(null);
    view(result);
    try {
      const qr = qrcode(0, "M");
      qr.addData(url);
      qr.make();
      const img = add(result, "img");
      img.alt = t.qrAlt;
      img.src = qr.createDataURL(5, 20);
    } catch {
      /* The code and link remain usable if the page blocks QR images. */
    }
    add(result, "strong", r.code);
    const end = new Date(r.expiresAt);
    add(
      result,
      "small",
      t.expires.replace("$1", end.toLocaleTimeString()) +
        (single ? " · " + t.expiresOnce : ""),
    );
    const actions = add(result, "div");
    actions.className = "row";
    button(actions, t.copyCode, () => copy(r.code));
    button(actions, t.copyLink, () => copy(url));
    button(result, t.sendAgain, () => view(editor)).className = "main";
    expiry = setTimeout(
      () => {
        result.replaceChildren();
        if (!result.hidden) {
          view(editor);
          status.textContent = t.expiredNotice;
        }
      },
      Math.max(0, end.getTime() - Date.now()),
    );
  }
  async function pickup() {
    const code = pin.value.replace(/\s/g, "").toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) throw 400;
    const r = await api("code/" + code).catch((e) => {
      if (e !== 404) throw e;
      return api("image/code/" + code);
    });
    GM_openInTab(site + "/t/" + encodeURIComponent(r.id), {
      active: true,
      setParent: true,
    });
    pin.value = "";
  }
})();
