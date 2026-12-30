// Which endings of a story cannot follow which choice. Each entry: the letter of the ending (a is the first) and the choices (0, 1, 2) it
// would contradict. A school you refused to pay for does not become famous. Where nothing fits, the follow-up tells only what happened.
const T=`tollgate b2 d2 e2;ledgerfire e02;newcoin c2 e2;beggarking b0 e0;tithewar b1;fairday a2 b2 d2 e2 f2;ratcatcher a2 c2 e2;strikework a02 b02;badfood d012;beastnear c02
noblefeud a2 b2 e2 f2;stolenheir a12 b02 f012;veteranmarch b012 c12;monument b2 c02 d2 e2;orphans a2 b2 d012 e2;foreignpriest c1 d1;harbourwreck a012 f012;lostroad a0 d01 f0
scholar a2 c2;raidersfort a012 c012 d01;wellwater b1;imposter b12 c12 d12;tradefraud b2 d2;academy a0 b2 c2 d2;oldwar b012 c012 d012;monopoly a1 b1 c1 d1 e1
smugglers c12 e01;debase a1 b1 c1 d1;lender a1 b1 c1 d1;charter a2 b2 c2 d2 e2;strike a012 d0;refugees a12 b12 c12 d12 e12;drain a01 b01 c01 d01;quarter b01 c01 d01;fever c2
envoy a0 d02;ward a2 b2 c2 d2;tribute d1;feud a1 d1;gifts a02 b1 d0;governor b1 d01;oldfamilies b1 c1;commons a2 b2;warparty b02 d2;peaceparty d012;census a2 d2
road a2 b2 c2 d2;mine a2;veterans a2 b0;fair a2 b2 c2 d12;grainprice c2;settlers a2 b2 c2 d2;tongue a1 b1 c2 d1;customs a1 b1 c0 d1;citizens a2 b2 d02;settlers2 b1;exiles a1 b1
portrait a2 b2 c2 d2;drought2 a12 d01;banditlord b02;harvestfeast a12 b12 c012 d012;healer a12 b0 c2;rivalcity a0;mercenaries a2 b2 c2 d2;fortress a12 b02 c1;oath a2 d0
famine2 b01;twinheirs a2 d2;pilgrims a2 b2 c01 d2;taxrevolt a012 c0;artisans a2 b2 c2 d2;townwork a2 b2 c2 d2;convert a2 b2 c0;navyport a2 b2 c2;informers a2 b2 c2 d2
emigrants2 a2 c0 d012;roadtoll2 a2 b2 c2 d2;governorcorrupt a12 c012;flood2 a12;locusts b0;miners a1 c2;forestrights a02 b02 c0 d01;printers a1 b02;schoolhouse a2 b2 c2 d2
piracy2 b1 c02 d01;shipwreck b01 d0;smuggling2 c12 d012;bandits2 c012;judgecase d12;lawcode a2 c2 d2;prison c01 d12;heirtutor a2 b2 d2;regency b02 d012;bastard a0 b12 c0
favorite a1 b12 c1 d1;frontiertown d01;nomads a2 b2 c01 d2;pestilence c01 d02;fire2 a02 b0;beggars b12 c01 d2;harbourworks a2 b0 c1;roadbuild a2 b2 c02 d2;coinage a0 b12 c01 d02
cityfreedom a1;oldsoldiers a12 d01;conscription b1 c1 d01;deserters a1 b02 c1 d01;spyring a0 b02 c12 d0;monastery a1 b02 d01;preacher b0;relic b01 c12 d02;witchhunt b2 c0 d01
astronomer b2 d2;border2 b0 c1 d1;hostages a1 b02 c1 d2;demand a1 c0 d0;embassy2 a2 b01 c2 d2;envoyinsult b02 c1 d1;alliancecall a2 b2 c2 d2;tradepact a1 b1 c1 d1
refugeeprince a1 b1 c1 d1;borderraid c2 d01;siegeend a12 b02 d0;mutiny b1 c01;warhero a2 d0;spoils a02 b12 c01 d2;prisoners a02 b01 c01 d12;fleetstorm a12 b0;navalclash a0 b12
pilgrimroad b02 c12 d01;oldgods b02 c1 d1;holyday a1 c1 d1;templebuild a2 b2 c2 d2;twofaiths c02;wolves a2 c02;horsefair a12 b02 c01 d012;irrigation a2 b2 c2 d2;earthquake a1 d0
mountainpass b2 c12;quarry a2 b2 c2 d01;weavers a2 b2 c02 d01;brewers a02 b12 c2;salttax a2 b2 c2 d2;lighthouse a2 b2 c2 d2;painter a2 b2 d2;chronicle a2 b01 c2 d2;courtpoison c02
courtdebt a2 b01 c02 d02;jousting a2 b2 c2 d2;governorrival d012;oldmentor a12 b2 c2 d012;colonyask a2 b1 c1 d12;mixedmarriage a1 c0 d1;languageschool a1 b02 d1
citizenrights a12 b2 c01 d02;slaves a12 c1 d1;nightwatch c02 d01;famineaid c02 d1;spysold a12 b0 d01;disputedheir a2 b2 c02`;
export const UNFIT:Record<string,Record<string,string>>=Object.fromEntries(T.split(/[;\n]/).map(x=>{const [id,...r]=x.trim().split(' ');return [id,Object.fromEntries(r.map(y=>[y[0],y.slice(1)]))];}));
// The endings that can follow this choice.
export const endingsOf=(kit:{id:string;D:string[]},o:number)=>kit.D.filter((_,i)=>!UNFIT[kit.id]?.['abcdefgh'[i]]?.includes(String(o)));
