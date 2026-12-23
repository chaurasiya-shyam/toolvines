// Stands in for the WebAssembly builds that satellite.js re-exports but we never use.
// Must stay an ES module: webpack parses it as one because satellite.js is "type": "module",
// and a CommonJS version crashes the Satellite Tracker with "module is not defined".
const emptyMock = {};
export default emptyMock;
