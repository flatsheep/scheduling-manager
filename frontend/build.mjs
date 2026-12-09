import {build} from 'esbuild';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
const component='../custom_components/scheduling_manager';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const registration=await readFile(`${component}/frontend.py`,'utf8');
if(!registration.includes(`CARD_VERSION = "${version}"`))throw new Error('Bundled card and frontend registration versions differ');
await build({entryPoints:['src/card.ts'],bundle:true,format:'esm',target:'es2022',outfile:'../dist/scheduling-manager-card.js',define:{__SCHEDULING_MANAGER_CARD_VERSION__:JSON.stringify(version)}});
// HACS installs only the integration directory: ship the complete application there.
await mkdir(`${component}/www`,{recursive:true});
await copyFile('../dist/scheduling-manager-card.js',`${component}/www/scheduling-manager-card.js`);
// HA installs its scoped custom-element registry during app bootstrap.
// Delay importing Lit/the card until that registry is ready.
await writeFile(`${component}/www/scheduling-manager-loader.js`,`await customElements.whenDefined('home-assistant');\nawait import('./scheduling-manager-card.js?v=${version}');\n`);
for(const name of ['LICENSE','THIRD_PARTY_NOTICES.md'])await copyFile(`../${name}`,`${component}/${name}`);
