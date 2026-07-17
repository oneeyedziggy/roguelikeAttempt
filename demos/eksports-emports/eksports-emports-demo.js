const eksports = {};

const eksport = (eksported, from) => {
  if (!eksports[from]) {
    eksports[from] = {};
  }
  eksports[from] = { ...eksports[from], ...eksported };
};

const emport = (name, from) => {
  return eksports?.[from]?.[name];
};

((module = 'math') => {
  const add = (a, b) => a + b;
  const multiply = (a, b) => a * b;
  eksport({ add, multiply }, module);
})();

((module = 'strings') => {
  const shout = (value) => String(value).toUpperCase();
  const repeat = (value, count = 2) => String(value).repeat(count);
  eksport({ shout, repeat }, module);
})();

const add = emport('add', 'math');
const multiply = emport('multiply', 'math');
const shout = emport('shout', 'strings');
const repeat = emport('repeat', 'strings');

const output = [
  `add(2, 3) = ${add(2, 3)}`,
  `multiply(4, 5) = ${multiply(4, 5)}`,
  `shout('roguelike') = ${shout('roguelike')}`,
  `repeat('hi', 3) = ${repeat('hi', 3)}`,
  `available namespaces: ${Object.keys(eksports).join(', ')}`,
].join('\n');

const outEl = document.getElementById('demoOutput');
outEl.textContent = output;

console.log('eksports/emports demo', { eksports, output });
