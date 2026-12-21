// The kinds of planet a world can be. How each is shaped is in land.ts. Poles are cold and the equator is warm on all.
                                                     
export const PLANETS       =[
 {id:'Earth-like',name:'Earth-like',text:'Two joined continents in the west, a great landmass and a southern continent in the east, and an island continent far off.'},
 {id:'Mixed continents',name:'Continents',text:'Several continents of different sizes with islands between them.'},
 {id:'Two continents',name:'Two continents',text:'An old world and a new world with an ocean between.'},
 {id:'Three continents',name:'Three continents',text:'Three large lands, all within reach of each other by sea.'},
 {id:'Many continents',name:'Small continents',text:'Six smaller continents. No land is far from the sea.'},
 {id:'Supercontinent',name:'Supercontinent',text:'Nearly all land in one mass, as on Earth 250 million years ago. Everyone has neighbours on every side.'},
 {id:'Inner sea',name:'Inner sea',text:'Lands gathered round a great sea with a strait to the ocean, like the Mediterranean. The sea is the high road.'},
 {id:'Land bridges',name:'Land bridges',text:'Continents joined by narrow necks of land. Whoever holds the necks holds the world.'},
 {id:'Archipelago',name:'Archipelago',text:'Many large islands. Ships decide everything.'},
 {id:'Island chains',name:'Island chains',text:'Long arcs of volcanic islands.'},
 {id:'Water world',name:'Water world',text:'Little land and a great deal of ocean.'},
 {id:'Dry world',name:'Dry world',text:'Mostly land, much of it desert, with a few inland seas that everybody wants.'},
 {id:'Ice age',name:'Ice age',text:'Ice reaches far from the poles and the good land lies in a belt round the equator.'},
 {id:'Hothouse',name:'Hothouse',text:'Warm to the poles, wet and overgrown, with high seas.'}];
// Maps used only by the tests. They are laid out by hand and are not planets anybody would live on.
export const FIXTURES=['Land bridge','Inland sea','Isolated continents','Island laboratory'];
export const CLIMATE                                        ={'Dry world':{warm:.05,wet:-.17},'Ice age':{warm:-.34,wet:-.04},Hothouse:{warm:.26,wet:.15}};
// A young world has high, sharp mountains and much iron near the surface. An old one is worn flat, and has had time to
// make oil.
export const AGES                                                                              ={
 young:{name:'Young',text:'High mountains and rugged borders. More iron, less oil.',peaks:1.75,iron:1.45,fuel:.65},
 mature:{name:'Middle-aged',text:'Mountains and plains in balance.',peaks:1,iron:1,fuel:1},
 old:{name:'Old',text:'Worn flat: wide plains, easy to cross and hard to defend. More oil, less iron.',peaks:.4,iron:.7,fuel:1.5}};
