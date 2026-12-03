importScripts('vendor/ml-matrix-6.15.1.js', 'vendor/jasmal-0.7.4.js', 'core.js?v=20261202-3',
  'engine.js?v=20261203-1', 'plot-data.js?v=20261203-1', 'compute.js?v=20261203-1');
const session = MatrixComputation.createSession();
function transfers(value, buffers = new Set()) {
  if (ArrayBuffer.isView(value)) buffers.add(value.buffer);
  else if (value && typeof value === 'object') Object.values(value).forEach(child => transfers(child, buffers));
  return [...buffers];
}
self.onmessage = function (event) {
  const { id, action, payload } = event.data;
  try {
    const result = session.run(action, payload);
    self.postMessage({ id, result }, transfers(result));
  } catch (error) { self.postMessage({ id, error: error.message }); }
};
