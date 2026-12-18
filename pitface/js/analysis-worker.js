importScripts("core.js");
self.onmessage = function (event) {
  try {
    const d=event.data;
    const result=PitFaceCore.analyzePixels(new Uint8ClampedArray(d.pixels),d.width,d.height,d.mmPerPixel,d.options);
    self.postMessage({result},[result.boundary.buffer]);
  } catch(error) {
    self.postMessage({error:error.message||"Ошибка обработки."});
  }
};
