const LISTS: Record<string, string> = {
  country: `usa america england uk britain scotland wales ireland canada mexico brazil argentina chile peru colombia venezuela ecuador bolivia uruguay paraguay cuba jamaica haiti
    guatemala honduras panama costa_rica puerto_rico dominican_republic el_salvador nicaragua spain portugal france germany italy austria switzerland belgium netherlands holland
    luxembourg denmark sweden norway finland iceland poland czechia czech_republic slovakia slovenia croatia serbia bosnia montenegro albania macedonia greece bulgaria romania
    hungary moldova ukraine belarus russia estonia latvia lithuania turkey georgia armenia azerbaijan kazakhstan uzbekistan mongolia china japan korea south_korea north_korea
    taiwan hong_kong vietnam thailand laos cambodia myanmar malaysia singapore indonesia philippines india pakistan bangladesh nepal sri_lanka afghanistan iran iraq syria
    lebanon israel palestine jordan saudi_arabia yemen oman qatar bahrain kuwait dubai egypt morocco algeria tunisia libya sudan ethiopia kenya uganda tanzania nigeria ghana
    senegal cameroon congo angola zambia zimbabwe namibia botswana south_africa madagascar australia new_zealand malta cyprus`,
  place: `europe asia africa antarctica texas california florida alaska hawaii london paris berlin rome madrid tokyo new_york moon mars space village city island`,
  food: `pizza burger burgers hamburger cheeseburger fries chips pasta spaghetti lasagna noodles ramen rice sushi tacos taco burrito burritos nachos kebab doner sandwich toast bread cheese
    eggs egg bacon sausage sausages hotdog hotdogs steak meat chicken nuggets fish shrimp soup salad potato potatoes curry dumplings pancakes waffles cereal cornflakes popcorn
    pretzel pretzels beans tofu falafel pierogi paella risotto omelette pie wings meatballs tuna salmon mashed_potatoes`,
  sweet: `chocolate candy icecream ice_cream cake cookies cookie donut donuts brownie brownies cupcake cupcakes gummies gummybears marshmallows pudding vanilla caramel honey muffin muffins
    lollipop cheesecake croissant churros jelly nougat`,
  fruit: `apple apples banana bananas orange_juice strawberry strawberries mango mangoes grapes pineapple watermelon melon peach peaches pear pears cherry cherries kiwi blueberries raspberries
    lemon lemons coconut avocado tomato tomatoes carrot carrots broccoli cucumber corn onion onions spinach peas vegetables fruit fruits`,
  drink: `water milk juice cola soda lemonade tea coffee cocoa hot_chocolate milkshake smoothie iced_tea`,
  animal: `dog dogs cat cats puppy puppies kitten kittens hamster hamsters rabbit rabbits bunny bunnies fish horse horses pony cow cows pig pigs sheep goat goats duck ducks chicken chickens bird birds
    parrot parrots owl owls eagle eagles penguin penguins dolphin dolphins whale whales shark sharks tiger tigers lion lions bear bears panda pandas wolf wolves fox foxes monkey monkeys
    gorilla elephant elephants giraffe giraffes zebra snake snakes lizard lizards turtle turtles frog frogs crocodile dragon dragons dinosaur dinosaurs spider spiders bee bees butterfly ants
    octopus jellyfish koala kangaroo raccoon squirrel hedgehog guinea_pig mouse rat otter otters seal unicorn unicorns bugs insects`,
  sport: `football soccer basketball baseball volleyball tennis table_tennis ping_pong badminton hockey golf rugby cricket swimming running boxing karate judo wrestling dancing gymnastics skating
    skateboarding snowboarding skiing surfing cycling biking climbing hiking bowling chess fishing parkour yoga archery handball sports sport`,
  color: `red blue green yellow orange purple pink black white grey gray brown cyan gold silver turquoise violet magenta lime`,
  music: `rap rock pop techno metal jazz edm lofi hiphop hip_hop classical phonk reggae country_music electro kpop punk blues house drum_and_bass dubstep music singing guitar piano drums`,
  thing: `rain snow sun summer winter spring autumn fall storms thunder school math maths homework reading books book drawing painting art history science biology chemistry physics geography english
    music movies movie series anime cartoons comics games gaming cars car trains train planes plane bikes bike motorcycles rockets robots computers computer phones phone tv internet memes
    sleeping sleep weekends weekend monday mondays friday fridays saturday sunday holidays vacation christmas halloween easter birthdays birthday beach mountains sea ocean forest nature camping
    travel travelling cooking baking gardening flowers trees money shopping clothes shoes hats socks parties party fireworks roller_coasters puzzles lego toys magic ghosts aliens zombies
    pirates ninjas knights superheroes horror comedy action fantasy scifi space_stuff stars`,
  shape: `square squares triangle triangles pentagon pentagons hexagon hexagons heptagon heptagons octagon octagons nonagon nonagons decagon decagons alpha_pentagon alpha_pentagons beta_pentagon beta_pentagons
    crasher crashers egg gem gems shiny shinies cube cubes`,
  tank: `basic twin sniper machine_gun flank_guard director pounder trapper smasher double_twin triple_shot gunner hexa_tank dual bulwark musket assassin hunter minigun rifle marksman bushwhacker artillery
    sprayer tri_angle auto_3 trap_guard tri_trapper triple_twin overseer cruiser underseer spawner manager big_cheese destroyer builder launcher shotgun eagle barricade overtrapper mega_smasher spike
    auto_smasher landmine hewn_double auto_double bent_double penta_shot spreadshot bent_hybrid triplet auto_gunner nailgun auto_4 machine_gunner gunner_trapper cyclone overgunner octo_tank hexa_trapper
    ranger falcon stalker auto_assassin single deadeye predator x_hunter poacher ordnance nimrod streamliner crop_duster vulture crossbow armsman revolver fork mortar beekeeper field_gun redistributor
    phoenix atomizer focal fighter booster bomber auto_tri_angle surfer auto_5 mega_3 banshee conqueror fortress septa_trapper architect overlord auto_overseer overdrive commander carrier battleship
    auto_cruiser necromancer maleficitor infestor factory auto_spawner annihilator hybrid construct auto_builder engineer boomer assembler skimmer twister swarmer sidewinder healer`,
  mode: `ffa rock_ffa maze_ffa tdm open_tdm duos squads clan_wars manhunt siege assault domination mothership tag capture_the_flag ctf soccer_mode outbreak blackout vampirism magic_maze colosseum labyrinth old_dreadnoughts arms_race growth asgard istrong_evolution evolution sandbox nexus forge`,
  stat: `reload penetration bullet_health bullet_damage bullet_penetration bullet_speed movement_speed speed body_damage max_health health shield shield_regen regen regeneration shield_capacity`,
};

const _kind = new Map<string, string>();
let _long: Set<string> | null = null;
function make(): void {
  _long = new Set();
  for (const k in LISTS) for (const w of LISTS[k].split(/\s+/)) if (w !== '') { const t = w.replace(/_/g, ' '); if (!_kind.has(t)) _kind.set(t, k); if (t !== w) _long.add(t.slice(0, t.indexOf(' '))); }
}
export const FIRST_NAMES: ReadonlySet<string> = new Set((
  `james john robert michael david william richard joseph thomas charles chris christopher daniel matthew anthony donald steven steve paul andrew andy joshua josh kenneth
    ken kevin brian george edward ed eddie ronald ron timothy tim timmy jason jeffrey jeff ryan jacob jake gary nicholas eric erik jonathan jon
    stephen larry justin scott brandon benjamin benji samuel sammy gregory greg alexander alexandre patrick patrik raymond jerry dennis tyler aaron jose adam nathan nate
    henry harry zachary zach zack douglas doug peter pete kyle noah ethan jeremy walter christian keith roger terry austin sean shawn gerald carl karl
    harold dylan arthur lawrence jordan jesse bryan bryce bruce gabriel gabe logan alan allen allan juan albert willie elijah wayne randall vincent vince mason
    roy ralph bobby russell bradley brad philip phillip phil eugene tom tommy tony oliver ollie liam lucas luke luca lukas oscar owen isaac isaiah
    caleb connor conor cameron evan gavin colin cody trevor travis derek derrick marcus marco mario martin marvin mateo matteo matt mathew maxim felix finn
    finley freddie fred freddy hugo hugh ian ivan igor jaden jayden jasper joel johan johannes jonas jonah julian julien kai kaden kurt lars leon
    leonard leonardo levi lewis louis luis malik manuel miguel milo moritz niko nikolai nolan omar otto pablo pedro pierre quentin rafael raphael ricardo riley
    rohan roman rory rudy sebastian seb sergio sergey simon stefan stan stanley theo theodore toby todd tobias troy uwe victor viktor vlad vladimir wesley
    xavier yusuf zayn ahmed ahmad ali amir ben sam alex nick leo jack emre mehmet mustafa hassan ibrahim karim mohamed mohammed samir tariq bilal
    kenji hiro yuki takeshi wei chen ming jin minh linh pavel piotr pawel tomasz jakub milan marek zoltan andrei dmitri alexei oleg yuri mary
    patricia jennifer jenny linda elizabeth liz lizzy barbara susan jessica jess sarah sara lisa nancy betty sandra margaret ashley kimberly kim emily emma donna
    michelle carol amanda melissa deborah stephanie steph rebecca becky laura sharon cynthia kathleen amy angela shirley anna anne ann annie brenda pamela nicole nikki
    katherine kate katie kathy samantha christine christina tina debra rachel carolyn janet maria mia heather diane julie julia joyce victoria vicky kelly lauren joan
    evelyn olivia judith megan meg cheryl martha andrea frances hannah jacqueline gloria jean teresa theresa sophia sophie sofia janice marie madison maddie kayla abigail
    abby alexis alexa alice alicia alina allison alyssa anastasia ava bella bianca brianna camila camille carla caroline cassie cathy celina charlotte chloe claire clara
    claudia daniela diana elena eleanor elise ella ellen ellie elsa erica erin eva fiona gabriella gina giulia hailey helen helena ida ines ingrid irene
    isabel isabella ivana jana jane janine jasmine joanna johanna josephine katarina katja kira klara lara layla lea leah lena leonie leticia lina lola lucia
    lucy luna lydia mara marina marlene martina maya mila milena mina miriam monica nadia naomi natalia natalie natasha nina nora olga paula petra sabrina
    sally savannah selena sienna simone stella susi sylvia tanya tara tatiana tessa valentina valerie vanessa vera veronica wendy yara yasmin zoe zoey fatima aisha
    zeynep elif hana sakura mei anya katya irina svetlana agnieszka magda zuzanna`).split(/\s+/));

export function kindOf(word: string): string { if (_long === null) make(); return _kind.get(word) ?? ''; }
const ONE_THING = /(?:^| )(?:octopus|walrus|tennis|gymnastics|chess|maths|physics|series|christmas|blues|nexus|fortress|texas|paris|mars|netherlands|philippines|wales|honduras|belarus|laos|cyprus|bass|duos|squads|old dreadnoughts|wars|boss|bus|class)$/;
export const isMany = (word: string): boolean => word === 'people' || (/^[a-z][a-z ]*s$/.test(word) && !ONE_THING.test(word));
export function opensLong(word: string): boolean { if (_long === null) make(); return _long!.has(word); }

export function named(W: readonly string[], kinds: ReadonlySet<string> | null = null): { word: string; kind: string; at: number }[] {
  const out: { word: string; kind: string; at: number }[] = [];
  for (let i = 0; i < W.length; i++) {
    let n = opensLong(W[i]) ? 3 : 1;
    for (; n > 0; n--) {
      if (i + n > W.length) continue;
      const w = W.slice(i, i + n).join(' '), k = kindOf(w);
      if (k === '' || (kinds !== null && !kinds.has(k))) continue;
      out.push({ word: w, kind: k, at: i }); i += n - 1;
      break;
    }
  }
  return out;
}
