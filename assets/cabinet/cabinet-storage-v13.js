/* Le Cabinet — browser-local scene storage. Unofficial extension; preserve upstream license and notices. */
(function () {
  "use strict";
  const MAX = 16000000;
  const DB = "ib-cabinet-local-v1";
  const STORE = "scenes";
  function validate(p) {
    if (!p || p.format !== "ib-cabinet" || p.version !== 1 || p.sceneVersion !== "6.9" || p.engine !== "160" || p.channel !== "ib-cabinet-v11") {
      throw new Error("请选择 V1.3 工坊导出的私人场景包。");
    }
    if (typeof p.scene !== "string" || p.scene.length < 10000 || new TextEncoder().encode(p.scene).length > MAX) {
      throw new Error("场景内容为空、异常或超过大小限制。");
    }
    for (const marker of ["ib-cabinet-fonts", "ib-cabinet-v11", "CabinetScene.ready()", "CabinetScene.open(i)", "musicBox65.project()"]) {
      if (!p.scene.includes(marker)) throw new Error("场景适配不完整：" + marker);
    }
    return {format: "ib-cabinet", version: 1, sceneVersion: "6.9", engine: "160", channel: "ib-cabinet-v11", scene: p.scene};
  }
  function connect() {
    return new Promise(function (resolve, reject) {
      if (!globalThis.indexedDB) { reject(new Error("当前浏览器不支持本地场景存储。")); return; }
      let blocked = false;
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = function () {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
      };
      request.onerror = function () { reject(request.error || new Error("无法打开场景库。")); };
      request.onblocked = function () {
        blocked = true;
        reject(new Error("场景库被其他页面占用，请关闭其他 IB 页面后重试。"));
      };
      request.onsuccess = function () {
        const db = request.result;
        if (blocked) { db.close(); return; }
        db.onversionchange = function () { db.close(); };
        resolve(db);
      };
    });
  }
  async function transaction(mode, operation) {
    const db = await connect();
    try {
      return await new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE, mode);
        let request;
        tx.oncomplete = function () { resolve(request?.result); };
        tx.onabort = function () { reject(tx.error || new Error("场景存储事务已取消。")); };
        tx.onerror = function () { reject(tx.error || new Error("场景存储失败。")); };
        try { request = operation(tx.objectStore(STORE)); }
        catch (error) { try { tx.abort(); } catch (_) {} reject(error); }
      });
    } finally { db.close(); }
  }
  window.IBCabinetStore = Object.freeze({
    validate,
    async parse(file) {
      if (!file?.size || file.size > MAX) throw new Error("场景包为空或超过 16 MB。");
      let data;
      try { data = JSON.parse(await file.text()); }
      catch (_) { throw new Error("无法解析场景包，请重新从工坊导出。"); }
      return validate(data);
    },
    async read() {
      const data = await transaction("readonly", function (store) { return store.get("current"); });
      return data ? validate(data) : null;
    },
    async has() {
      return Boolean(await transaction("readonly", function (store) { return store.count("current"); }));
    },
    async save(data) {
      const pack = validate(data);
      await transaction("readwrite", function (store) { return store.put(pack, "current"); });
    },
    async remove() {
      await transaction("readwrite", function (store) { return store.delete("current"); });
    }
  });
})();
