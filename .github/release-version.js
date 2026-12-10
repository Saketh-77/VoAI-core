// Prints the version to release: package.json's if higher than the latest release, else the next patch.
const [latest, wanted] = process.argv.slice(2);
const [a, b] = [latest, wanted].map((v) => {
  if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error(`not X.Y.Z: ${v}`);
  return v.split('.').map(Number);
});
const higher = (b[0] - a[0] || b[1] - a[1] || b[2] - a[2]) > 0;
console.log(higher ? wanted : `${a[0]}.${a[1]}.${a[2] + 1}`);
