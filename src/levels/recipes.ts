// Each course has an authored sequence of encounters. The geometry builder adds
// deterministic variation within the safe ranges for each encounter.
export const COURSES = [
  [
    ['First Footing','NXNCNH'],['Loose Change','NCXNDH'],['Roof Signal','NXHCPN'],
    ['Paper Roof','NCDCNX'],['The Long Step','NBNXCN'],['False Beacon','NDHXCN'],
    ['Crosswind','NMNXCHN'],['Switchback','NSXCBHN'],['Last Tile','NCDXMBHN'],['Circuit Keeper','NXBCSHX']
  ],
  [
    ['First Dive','NHDNXN'],['Bubble Ladder','NHMNCN'],['Reef Patrol','NPXHNC'],
    ['Sunken Signal','NDSHCP'],['Pressure Lock','NSMBXN'],['Coral Maze','NHDPXCN'],
    ['Deep Current','NMBHPCX'],['Air Pocket','NSHCDMX'],['Vault Drift','NBPXHCS'],['Pearl Warden','NSBPHXC']
  ],
  [
    ['Takeoff','NNXNHN'],['Cloud Steps','NHNXMH'],['Wind Shift','NMHXNX'],
    ['Twin Gates','NXMXHN'],['Updraft','NHMNSX'],['Cloud Bank','NSXHMN'],
    ['Crosswind','NMXHXS'],['High Pressure','NHSMXN'],['Relay Rush','NXMSHXN'],['Sky Warden','NSMXHXS']
  ],
  [
    ['Root Trail','NHNCXN'],['Bramble Lift','NMHXCN'],['Canopy Cut','NHBXCN'],
    ['Root Shift','NSHCXN'],['Thorn Loop','NPXDHN'],['Moss Bridge','NBHMCXN'],
    ['Spore Run','NMXSPHN'],['Canopy Relay','NSBHCXN'],['Root Tangle','NPDXMBHN'],['Root Keeper','NSBXPCH']
  ],
  [
    ['Warm Start','NXNCXN'],['Heat Sink','NCXMBN'],['Piston Row','NMSXCN'],
    ['Forge Teeth','NXPCDN'],['Ember Bridge','NBXCMS'],['Hot Rail','NSXPMN'],
    ['Furnace Lift','NMSBXC'],['Slag Drop','NCDBXSN'],['Heat Relay','NBSPXCM'],['Forge Keeper','NSBXPCM']
  ],
  [
    ['Ice Steps','NNHNXN'],['Mirror Climb','NHNMHN'],['Cold Switch','NSHNMX'],
    ['Glass Shelf','NHCXHN'],['Blue Ladder','NMXHNCS'],['Crystal Turn','NHSXHM'],
    ['Frost Lift','NMSHXC'],['Thin Ice','NCCHXSM'],['Glacier Relay','NSMHCXN'],['Ice Keeper','NSHCMXS']
  ],
  [
    ['Metro Entry','NXNPMN'],['Signal Lift','NMSXCN'],['Platform Six','NBXPHN'],
    ['Switch Track','NSXMBN'],['Late Train','NPMXCN'],['Neon Gap','NBHXSCP'],
    ['Cross Track','NSMBXPN'],['Pulse Line','NMXSCBH'],['Night Express','NBPSXMC'],['Rail Keeper','NSBXPMC']
  ],
  [
    ['Dune Walk','NHNCXN'],['Sand Bridge','NBNXHN'],['Ruins Patrol','NPXHDN'],
    ['Wind Gate','NMSXCN'],['Dune Shift','NSHBCN'],['Buried Road','NDHPMX'],
    ['Sirocco','NMBXSC'],['Sand Relay','NSBPXHN'],['Ruin Run','NBDXSMC'],['Dune Keeper','NSBPHXC']
  ],
  [
    ['Orbit Entry','NMNHXN'],['Solar Arc','NHMXNN'],['Drift Window','NMXHNX'],
    ['Satellite Line','NSMXHN'],['Gravity Well','NMHSXN'],['Orbit Relay','NXMSHN'],
    ['Outer Ring','NMSHXN'],['Eclipse Pass','NSXMHN'],['Drift Sprint','NMXSHXN'],['Orbit Keeper','NSMXHXS']
  ],
  [
    ['Crown Entry','NSXCNH'],['Gear Bridge','NBMXCN'],['Royal Switch','NSXPHN'],
    ['Engine Room','NMCXDS'],['Crown Lift','NMSBXH'],['Gear Teeth','NXPBSC'],
    ['Core Relay','NSMBXPCH'],['Final Drive','NBXMSCPH'],['Crown Circuit','NSBPDXMC'],['Engine Keeper','NSBMXPCH']
  ]
] as const;
export function courseRecipe(world:number,rank:number) {
  const [name,pattern]=COURSES[world]![rank]!;
  return {name,sections:[...pattern]};
}
