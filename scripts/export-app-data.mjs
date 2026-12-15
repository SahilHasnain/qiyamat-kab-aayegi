import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';

const db=new DatabaseSync('D:/Projects/qiyamat-kab-aayegi/assets/db/qiyamat-kab-aayegi.db');
const sections=db.prepare("SELECT id,section_no,title FROM section ORDER BY section_no").all();
const byNo=Object.fromEntries(sections.map(s=>[s.section_no,s]));
const blockStmt=db.prepare("SELECT id,sequence_no,block_type,pdf_page,printed_page,text FROM block WHERE section_id=? ORDER BY sequence_no");

const groups=[
  {title:'Abde Mustafa Organisation Ke Baare Mein', nos:[1]},
  {title:'Qiyamat Ka Bayan', nos:[2,3]},
  {title:'Qiyamat Kis Tarah Aayegi', nos:[4]},
  {title:'Maidane Mahshar', nos:[5]},
  {title:'Naama-e-Aamaal', nos:[6]},
  {title:'Meezan-e-Amal', nos:[7]},
  {title:'Hisab wa Kitab', nos:[8]},
  {title:"Shafa'at", nos:[9]},
  {title:'Jannat aur Dozakh', nos:[10,11]},
  {title:'Qiyamat Par Imaan', nos:[12]},
  {title:'Qiyamat Kab Aayegi', nos:[13]},
  {title:'Qiyamat Ka Saal Kyun Chhupaya Gaya?', nos:[14]},
  {title:'Ilm-e-Nubuwwat Ki Teen Qismein', nos:[15]},
  {title:'Qiyamat Ki Nishaniyan', nos:[16]},
  {title:'Nange Charwahe Mahalon Mein (Hadees 1)', nos:[17,18]},
  {title:'Mard Kam Auratein Zyada (Hadees 2)', nos:[19,20]},
  {title:'Ilm Utha Liya Jayega', nos:[21]},
  {title:'Zina Ki Zyadti', nos:[22]},
  {title:'Sharab Noshi Ki Kasrat', nos:[23]},
  {title:'Mard Kam Auratein Zyada (Tafseel)', nos:[24]},
  {title:'Imaam Nahi Milega (Hadees 3)', nos:[25,26]},
  {title:'Fitnon Ke Toofan (Hadees 4)', nos:[27,28]},
  {title:'Amanat Ki Barbadi (Hadees 5)', nos:[29,30]},
  {title:'Masjidon Par Fakhr (Hadees 6)', nos:[31,32]},
  {title:'Ameerul Momineen Ka Qatl (Hadees 7)', nos:[33,34]},
  {title:'Kameenon Ki Khushhaali (Hadees 8)', nos:[35,36]},
  {title:'Ulama Qatl Kiye Jayenge (Hadees 9)', nos:[37,38]},
  {title:'Deen Se Nikal Jane Wali Qaum (Hadees 10)', nos:[39,40]},
  {title:'Hajare Aswad Ukhada Jayega (Hadees 11)', nos:[41,42]},
  {title:'Taare Saron Par Girenge (Hadees 12)', nos:[43,44]},
  {title:'Be Hayai Ki Intiha (Hadees 13)', nos:[45,46]},
  {title:'Turkon Se Jung (Hadees 14)', nos:[47,48]},
  {title:'Ek Kazzab Ek Muhlik (Hadees 15)', nos:[49,50]},
  {title:'Talwarein Jihad Se Muattal (Hadees 16)', nos:[51,52]},
  {title:'Dajla Ke Pul Par Jung-e-Azeem (Hadees 17)', nos:[53,54]},
  {title:'Hijaaz Ki Aag (Hadees 18)', nos:[55,56]},
  {title:'Registane Arab Mein Baag (Hadees 19)', nos:[57,58]},
  {title:'Madeena Ki Veerani (Hadees 20)', nos:[59,60]},
  {title:'Sone Ka Pahad (Hadees 21)', nos:[61,62]},
  {title:'Qaisar wa Kisra Ke Khazane (Hadees 22)', nos:[63,64]},
  {title:'Tiddiyon Ki Halaakat (Hadees 23)', nos:[65,66]},
  {title:"Huroof-e-Qur'an Ka Mitna (Hadees 24)", nos:[67,68]},
  {title:'Khoon Rezi Ki Kasrat (Hadees 25)', nos:[69,70]},
  {title:'Masjidon Mein Duniya Ki Baatein (Hadees 26)', nos:[71,72]},
  {title:'30 Muddaeyane Nubuwwat (Hadees 27)', nos:[73,74]},
  {title:"Ka'aba Ko Dhaane Wala (Hadees 28)", nos:[75,76]},
  {title:'Aadmi Qabr Ke Upar Lotega (Hadees 29)', nos:[77,78]},
  {title:'Lathbaaz Badshah (Hadees 30)', nos:[79,80]},
  {title:'Fath-e-Baitul Muqaddas (Hadees 31)', nos:[81,82]},
  {title:'Arab Mein Dobara But Parasti (Hadees 32)', nos:[83,84]},
  {title:'Chaar Futoohat (Hadees 33)', nos:[85,86]},
  {title:'Joote Ka Feeta Bolega (Hadees 34)', nos:[87,88]},
  {title:'Basra Ke Bandar Hone Wale (Hadees 35)', nos:[89,90]},
  {title:'Maskh Ke Teen Waqiyaat', nos:[91]},
  {title:'Pattharon Ki Barish (Hadees 36)', nos:[92,93]},
  {title:'Chand Khasf - Zameen Mein Dhansna', nos:[94]},
  {title:'Chand Qazf - Patthar Barasna', nos:[95]},
  {title:'Pura Lashkar Zameen Ke Andar (Hadees 37)', nos:[96,97]},
  {title:'Masjidul Ashshaar Ke Shuhada (Hadees 38)', nos:[98,99]},
  {title:'Yahoodiyon Ka Qatl-e-Aam (Hadees 39)', nos:[100,101]},
  {title:'Ek Baras Ek Mahina Ke Barabar (Hadees 40)', nos:[102,103]},
  {title:'Pahadon Ka Tal Jana (Hadees 41)', nos:[104,105]},
  {title:'Surkh Aandhi (Hadees 42)', nos:[106,107]},
  {title:'Chand Rang Ki Aandhiyan', nos:[108]},
  {title:"Naara-e-Takbeer Se Qila Fatah (Hadees 43)", nos:[109,110]},
  {title:'100 Mein Se 99 Maqtool (Hadees 44)', nos:[111,112]},
  {title:'Fatah-e-Qustuntuniya (Hadees 45)', nos:[113,114]},
  {title:'Hath Mein Angara (Hadees 46)', nos:[115,116]},
  {title:'Imaam Mehdi Ka Zuhoor (Hadees 47)', nos:[117,118]},
  {title:"Imaam Mehdi Ki Bay'at", nos:[119]},
  {title:'Hazrate Eisa Alaihissalam Ka Nuzool (Hadees 48)', nos:[120,121]},
  {title:'Dajjaal Ka Nikalna (Hadees 49)', nos:[122,123]},
  {title:'Dhunwa', nos:[124]},
  {title:'Dajjaal', nos:[125]},
  {title:'Daabbatul Ard', nos:[126]},
  {title:'Sooraj Ka Pachchhim Se Tuloo Hona', nos:[127]},
  {title:'Hazrate Eisa Alaihissalam Ka Nuzool', nos:[128]},
  {title:'Yajooj wa Majooj', nos:[129]},
  {title:'Qiyamat Ki Hawa (Hadees 50)', nos:[130,131]},
];

function cleanBlockText(text, sectionTitle){
  let t = text.replace(/\r\n/g,'\n').trim();
  const lines = t.split('\n');
  if(lines.length>0){
    const first = lines[0].trim().toLowerCase().replace(/[:\s]+$/,'').replace(/[’‘]/g,"'");
    const title = sectionTitle.trim().toLowerCase().replace(/[:\s]+$/,'').replace(/[’‘]/g,"'");
    if(first === title){
      lines.shift();
      t = lines.join('\n').trim();
    }
  }
  return t;
}

function joinParts(parts){
  let out = '';
  for(const raw of parts){
    const part = raw.trim();
    if(!part) continue;
    if(!out){ out = part; continue; }
    const prev = out.trimEnd();
    const next = part.trimStart();
    // If previous ends with sentence-ending punctuation or colon-like break, start new paragraph.
    // If it looks like a mid-sentence split (ends with letter/number/comma/spaceish) and next starts lowercase, join with a space.
    const prevEnd = prev.slice(-1);
    const nextStart = next.charAt(0);
    const sentenceEnd = /[.!??"'”)\]]/.test(prevEnd);
    const nextIsLower = /[a-z(]/.test(nextStart);
    const prevLooksContinuation = /[a-zA-Z0-9,;:\-]/.test(prevEnd);
    if(!sentenceEnd && prevLooksContinuation && nextIsLower){
      out = prev + ' ' + next;
    } else {
      out = prev + '\n\n' + next;
    }
  }
  return out.replace(/\n{3,}/g,'\n\n').trim();
}

const topics = groups.map((g, idx) => {
  const parts=[];
  for(const no of g.nos){
    const sec = byNo[no];
    if(!sec) throw new Error('missing section '+no);
    const blocks = blockStmt.all(sec.id);
    for(const b of blocks){
      const ct = cleanBlockText(b.text, sec.title);
      if(ct) parts.push(ct);
    }
  }
  return { id: idx+1, title: g.title, sourceSectionNos: g.nos, text: joinParts(parts) };
});

const book = {
  meta: { id: 1, slug: 'qiyamat-kab-aayegi', title: 'Qiyamat Kab Aayegi', author: 'Allama Abdul Mustafa Aazmi', language: 'Roman Urdu', sourceFile: '433-Qiyamat Kab Aayegi.pdf' },
  topics,
};

fs.mkdirSync('D:/Projects/qiyamat-kab-aayegi/src/data',{recursive:true});
fs.writeFileSync('D:/Projects/qiyamat-kab-aayegi/src/data/book.ts', `export const bookData = ${JSON.stringify(book)} as const;\n`);
console.log('topics', topics.length);
