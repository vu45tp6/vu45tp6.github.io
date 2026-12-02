importScripts('vendor/algebrite-1.4.0.js', 'exact.js?v=20261202-3');
self.onmessage = function (event) {
  try {
    self.postMessage({ id: event.data.id, proof: MatrixExact.certify(event.data.input, event.data.result, event.data.properties) });
  } catch (_) { self.postMessage({ id: event.data.id, proof: { exact: false, factorTex: {}, propertyTex: {} } }); }
};
