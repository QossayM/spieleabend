// Reaktionen auf öffentliche Spielstände, persönliche Rückmeldungen und die Spieluhr.
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm");
const ctx = { setInterval(){} };
vm.runInNewContext(fs.readFileSync(__dirname + "/../public/common.js","utf8"), ctx);
const {fanusReaktion, fanusZeit} = ctx;
const you = {id:"a",team:0};
let n = 0;
function pruefe(game, phase, zustand, erwartet, freigabe){
  assert.equal(fanusReaktion({game,phase,...zustand}, null, freigabe), erwartet, game + " " + phase);
  n++;
}

pruefe("sch","guess",{guesses:[]},"frage");
pruefe("sch","guess",{guesses:[{submitted:true},{},{}]},"lupe");
pruefe("sch","guess",{guesses:[{submitted:true},{}]},"sterne");
pruefe("sch","reveal",{you,guesses:[{id:"a",pts:0}]},"traurig");
pruefe("sch","reveal",{you,guesses:[{id:"a",pts:3}]},"lob");

pruefe("leo","buzz",{cur:{wrongs:[]}},"start");
pruefe("leo","buzz",{cur:{wrongs:[{}]}},"staunen");
pruefe("leo","answer",{cur:{checking:true}},"lupe");
pruefe("leo","result",{cur:{ok:true}},"lob");
pruefe("leo","result",{you,cur:{ans:[{team:0,done:true,ok:false},{team:1,done:true,ok:true}]}},"traurig");

pruefe("act","who",{},"winken");
pruefe("act","ready",{},"psst");
pruefe("act","run",{mode:"draw"},"lupe");
pruefe("act","run",{mode:"mime"},"lachen");
pruefe("act","run",{mode:"say"},"sterne");
pruefe("act","run",{wn:1,guessed:1},"lob");
pruefe("act","result",{guessed:2},"sieg");

const cats = ["Stadt","Land","Fluss"];
pruefe("slf","write",{cats,prog:[]},"start");
pruefe("slf","write",{cats,prog:[{ok:0,filled:1}]},"lupe");
pruefe("slf","write",{cats,prog:[{ok:2,filled:2}]},"sterne");
pruefe("slf","write",{cats,you,mine:[{st:"bad"}]},"frage");
pruefe("slf","review",{you,roundPts:{a:20}},"lob");

pruefe("bluff","write",{prog:[{},{}]},"psst");
pruefe("bluff","write",{you,prog:[{id:"a",wrote:true},{}]},"lob");
pruefe("bluff","vote",{prog:[{},{}]},"lupe");
pruefe("bluff","vote",{prog:[{voted:true},{}]},"nervoes");
pruefe("bluff","reveal",{},"lachen");

pruefe("who","hints",{hint:0},"frage");
pruefe("who","hints",{hint:1},"lupe");
pruefe("who","hints",{hint:4},"nervoes");
pruefe("who","hints",{you,mine:{locked:true}},"traurig");
pruefe("who","hints",{you,mine:{solved:{}}},"lob");

pruefe("stn","write",{mine:{wrote:"Person"}},"lob");
pruefe("stn","play",{turn:"a",you},"frage");
pruefe("stn","play",{turn:"b",you,lastGuess:{fresh:true,ok:false}},"traurig");
pruefe("stn","play",{turn:"b",you,lastGuess:{fresh:false,ok:false}},"lupe");

for (const spy of [true,false]){
  pruefe("spy","talk",{you,mine:{spy}},"lupe");
  pruefe("spy","vote",{you,mine:{spy}},"frage");
}
pruefe("spy","reveal",{outcome:"escaped"},"lachen");
pruefe("spy","reveal",{outcome:"caught"},"lob");

for (const role of ["maf","doc","det","citizen"]){
  pruefe("mafia","night",{you,mine:{role}},"schlaf");
}
pruefe("mafia","morning",{news:{victim:"A"}},"psst",0);
pruefe("mafia","morning",{news:{victim:"A"}},"traurig",1);
pruefe("mafia","morning",{news:{saved:true}},"lob",1);
pruefe("mafia","over",{winner:"jester",hold:1},"psst");
pruefe("mafia","over",{winner:"jester"},"nervoes",2);
pruefe("mafia","over",{winner:"jester"},"lachen",3);

for (const [pose,zeit,erwartet] of [["lupe",11,"lupe"],["lupe",10,"staunen"],["frage",5,"nervoes"],["lob",1,"lob"],["traurig",3,"traurig"],["schlaf",0,"schlaf"]]){
  assert.equal(fanusZeit(pose,zeit),erwartet);
  n++;
}
console.log(n + " bestanden");
