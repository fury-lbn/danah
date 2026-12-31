(() => {
  "use strict";
  const image = {url:"assets/ending-share.jpeg",name:"M-and-D.jpeg",type:"image/jpeg"};
  const motion = {url:"assets/ending-motion-share.mp4",name:"M-and-D-motion.mp4",type:"video/mp4"};
  const files = new Map();
  const status = document.getElementById("share-status");

  async function prepare(item) {
    try {
      const response = await fetch(item.url);
      if (!response.ok) return;
      const blob = await response.blob();
      files.set(item.name,new File([blob],item.name,{type:item.type}));
    } catch (_) {
      // The direct download fallback still works without a File object.
    }
  }

  function download(item) {
    const link = document.createElement("a");
    link.href = item.url;
    link.download = item.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    status.textContent = "تم طلب تنزيل الملف؛ تگدرين تشاركينه من جهازج.";
  }

  async function share(item) {
    const file = files.get(item.name);
    const payload = file ? {files:[file],title:"M ♥ D"} : null;
    if (payload && typeof navigator.share === "function") {
      try {
        if (typeof navigator.canShare !== "function" || navigator.canShare(payload)) {
          await navigator.share(payload);
          status.textContent = "";
          return;
        }
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    download(item);
  }

  document.addEventListener("christmas:ending-stage", () => {
    // Load both media assets before the user taps, preserving native share activation.
    prepare(image);
    prepare(motion);
  }, {once:true});
  document.getElementById("share-image").addEventListener("click", () => share(image));
  document.getElementById("share-motion").addEventListener("click", () => share(motion));
})();
