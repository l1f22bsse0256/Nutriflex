async function ok(id) {
  try {
    const r = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, { method: 'HEAD' });
    return r.status;
  } catch {
    return 0;
  }
}

const ids = process.argv.slice(2);
for (const id of ids) {
  console.log(id, await ok(id));
}
