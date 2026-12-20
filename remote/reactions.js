// Closing Bell reaction library.
// Every line is "tone|text". Tones: f friendly, t teasing, d dramatic, s silly.
// Blanks: {name} the player the line is about, {stock} the commodity, {amount} money,
// {price} a price, {leader} the current leader, {target} someone being taunted.
// Edit freely: add lines to any list, keep the "tone|" prefix.

export const LINES = {
// ---------- price moves ----------
up: [
 'f|Nice roll, {name}!', 'f|Up we go!', 'f|{stock} climbing. Love to see it.', 'f|Solid move.', 'f|Green is a good color on you, {name}.',
 'f|Every nickel counts.', 'f|Steady gains, {name}.', 'f|That helps somebody.', 'f|A step in the right direction.', 'f|{stock} says thank you.',
 't|Lucky…', 't|Show-off.', 't|Beginner\'s luck, {name}?', 't|Don\'t let it go to your head.', 't|Enjoy it while it lasts.',
 't|Even a broken clock, {name}…', 't|Oh, so NOW the dice like you.', 't|I\'ll allow it.', 't|Somebody\'s feeling smug.', 't|Was that on purpose?',
 'd|The bulls are running!', 'd|{stock} rises from the ashes!', 'd|The market has spoken!', 'd|Upward and onward!',
 's|Peg go up. Me happy.', 's|Boing!', 's|Hop hop hop.', 's|The peg did a little jump. Adorable.', 's|Wheee!', 's|{stock} had its coffee this morning.'
],
up_big: [
 'f|Twenty cents! Big roll, {name}!', 'f|Now THAT is a roll.', 'f|Four holes in one go!', 'f|Huge, {name}!', 'f|{stock} is flying!',
 'f|What a jump!', 'f|That one counts double in my book.', 'f|Big money move.',
 't|Must be nice.', 't|Okay, who loaded the dice?', 't|{name}, are you blowing on those dice?', 't|Calm down, Warren Buffett.',
 't|I\'m reporting this to the authorities.', 't|That\'s rigged and you know it.', 't|Did you pay off the dice, {name}?', 't|Bragging rights: temporarily granted.',
 'd|ROCKET TO THE MOON!', 'd|{stock} just went vertical!', 'd|Hold on to your hats!', 'd|The crowd goes wild!', 'd|Historic! Unprecedented! Twenty cents!',
 's|{stock} found a trampoline.', 's|The peg needs a parachute.', 's|Peg went to space. Peg is an astronaut now.', 's|Zoom zoom.', 's|Somebody call NASA, {stock} is in orbit.'
],
down: [
 'f|Small dip, it\'ll bounce back.', 'f|Just a little breather for {stock}.', 'f|Could be worse!', 'f|It happens, {name}.', 'f|Buy the dip?',
 'f|A bump in the road.', 'f|Shake it off.', 'f|Nothing a good roll can\'t fix.',
 't|Oops.', 't|Smooth move, {name}.', 't|Thanks for that, {name}.', 't|Was that necessary?', 't|My portfolio would like a word.',
 't|You did that on purpose.', 't|I see how it is.', 't|Rude.', 't|Who taught you to roll?', 't|Remind me never to hire you as my broker.',
 'd|A shadow falls over {stock}.', 'd|The bears are stirring…', 'd|Dark days ahead.', 'd|And so it begins.',
 's|Peg go down. Me sad.', 's|Bonk.', 's|{stock} tripped on the stairs.', 's|The peg needed a nap.', 's|Whoopsie daisy.', 's|Gravity: still working.'
],
down_big: [
 'f|Ouch! It\'ll recover.', 'f|Deep breaths, everyone.', 'f|That one stung.', 'f|Big drop, but the game\'s not over.',
 'f|Hang in there, {stock} holders.', 'f|Bargain prices incoming!',
 't|Ouch!', 't|Called it.', 't|{name}, what did {stock} ever do to you?', 't|Twenty cents?! Unbelievable.', 't|Somebody owes me an apology.',
 't|And you call yourself a trader.', 't|Thanks, I hated those shares anyway.', 't|I\'m never letting you roll again, {name}.', 't|Was it worth it?',
 'd|{stock} is in free fall!', 'd|Sell! SELL!', 'd|The floor gave way!', 'd|Panic on the trading floor!', 'd|Mayday, mayday!', 'd|It\'s a bloodbath out there.',
 's|{stock} fell down the well.', 's|The peg slipped on a banana peel.', 's|Elevator going DOWN.', 's|Timber!', 's|{stock} went cliff diving.'
],
// ---------- dividends ----------
div: [
 'f|Payday!', 'f|Dividends for everybody holding!', 'f|Cha-ching!', 'f|Money money money.', 'f|Nice payout!', 'f|The gift that keeps on giving.',
 'f|{stock} pays the bills.', 'f|Love a dividend.', 'f|Collect that cash!',
 't|Must be nice.', 't|Share the wealth!', 't|Don\'t spend it all in one place.', 't|Some of us are still waiting on ours.', 't|Rich get richer.',
 't|Wow, look at Mr. Moneybags.', 't|Must be nice to own {stock}.', 't|I\'ll take my cut now, thanks.',
 'd|The coins rain down!', 'd|A golden shower of profits!', 'd|The vault doors swing open!', 'd|Fortune smiles today!',
 's|Coins go brrrr.', 's|Make it rain!', 's|Pennies from heaven.', 's|I heard coins. I came running.', 's|Ka-ching ka-ching ka-ching.'
],
div_me: [
 'f|Thank you kindly!', 'f|Best roll of the day, {name}!', 'f|I owe you one, {name}.', 'f|You\'re my favorite person right now.', 'f|Bless you, {name}.',
 'f|That went straight to my cash tray.', 'f|Now we\'re talking!', 'f|{name}, you\'re a hero.', 'f|Keep \'em coming!', 'f|Thanks for the paycheck.',
 't|Finally, a roll that helps ME.', 't|About time somebody rolled for me.', 't|I knew holding {stock} would pay off.', 't|You can roll for me anytime.',
 't|Don\'t worry, I\'ll put it to good use.', 't|My shares, my rules, my money.',
 'd|I\'M RICH!', 'd|My investments are vindicated!', 'd|The prophecy is fulfilled!', 'd|This is my moment!',
 's|*happy coin noises*', 's|I\'m buying a yacht. A small one. A toy yacht.', 's|Swimming in coins like a cartoon duck.', 's|Treat yourself, me!'
],
div_none: [
 'f|A dividend nobody can spend. Classic.', 'f|Maybe next time somebody will own {stock}.', 'f|Well, it\'s the thought that counts.', 'f|Note to self: buy {stock}.',
 't|All that money and nowhere to go.', 't|Should\'ve bought {stock}, everyone.', 't|Who wants free money? Nobody? Okay.', 't|A party with no guests.',
 't|Missed opportunity, folks.', 't|And not a single one of us owns it. Brilliant.', 't|{name} paid a dividend to ghosts.', 't|We are all geniuses.',
 'd|A fortune, lost to the void!', 'd|The coins fall… on empty pockets.', 'd|Such wasted riches!', 'd|Tragedy!',
 's|The dividend went to the bank\'s pet goldfish.', 's|The money is very confused.', 's|Coins: launched. Pockets: missing.', 's|Return to sender.',
 's|Somewhere, a dividend is crying.', 's|That money went to a nice farm upstate.'
],
div_below_par: [
 'f|No dividend below par. Rules are rules.', 'f|Get it back over a dollar first!', 'f|So close, {stock}.', 'f|{stock} needs to climb a bit first.',
 't|Denied!', 't|Nice try, {name}.', 't|The dice giveth, the rules taketh away.', 't|Not today.', 't|Ha! No soup for you.', 't|Womp womp.',
 't|Shoulda kept it above par.', 't|Read the rules, {name}.',
 'd|The vault stays locked!', 'd|The bank laughs at {stock}!', 'd|So close… yet so far.',
 's|The dividend is stuck in traffic.', 's|Error 404: dividend not found.', 's|The peg tried its best.', 's|Sad trombone.', 's|{stock} forgot its wallet.'
],
// ---------- splits and crashes ----------
split: [
 'f|SPLIT! Double the shares!', 'f|Two dollars! Shares doubled!', 'f|Congrats to everyone holding {stock}!', 'f|What a ride!', 'f|Double trouble, in a good way.',
 'f|Splits are the best.', 'f|Hard work pays off, {stock}!',
 't|Must be nice, {stock} people.', 't|Some of us didn\'t buy {stock}. Thanks for the reminder.', 't|Lucky, lucky, lucky.', 't|I\'m not jealous. You\'re jealous.',
 't|Okay that one hurts to watch.', 't|Who\'s the genius now? Not me.',
 'd|THE SPLIT HAS ARRIVED!', 'd|The legend grows!', 'd|History is made on the trading floor!', 'd|Two dollars! TWO DOLLARS!', 'd|It\'s happening!',
 's|Mitosis!', 's|The shares had babies.', 's|Copy, paste!', 's|Now there\'s twice as much to lose.', 's|Double stuffed.'
],
split_me: [
 'f|My shares doubled! Thank you, {name}!', 'f|Best. Roll. Ever.', 'f|I\'ll never doubt you again, {name}.', 'f|You\'ve made me very happy.',
 'f|I knew {stock} would get there!', 'f|Patience pays!',
 't|Told you {stock} was the play.', 't|Bow down to my portfolio.', 't|Who\'s laughing now?', 't|Taking notes, everyone?',
 'd|VINDICATION!', 'd|My empire doubles!', 'd|I am unstoppable!', 'd|Destiny!',
 's|*victory dance*', 's|I\'m framing this roll.', 's|Twice the shares, twice the swagger.', 's|Excuse me while I count my new shares. Slowly.'
],
split_none: [
 'f|A split and nobody holds it. Wild.', 'f|Well, {stock} had a nice day at least.', 'f|Back to a dollar. Fresh start, {stock}.',
 't|We all just watched money evaporate.', 't|Nobody saw that coming. Literally nobody.', 't|Imagine owning {stock} right now. I can\'t.',
 'd|A split for no one!', 'd|The greatest rally nobody saw!',
 's|The shares doubled from zero to zero.', 's|0 × 2 = still sad.', 's|{stock} split and nobody clapped.'
],
crash: [
 'f|Oh no, {stock}!', 'f|Ouch. Thoughts and prayers.', 'f|Rest in peace, {stock}.', 'f|It\'ll be back at a dollar. Fresh start.', 'f|Sorry, {stock} holders.',
 'f|That\'s rough, buddy.',
 't|RIP {stock}.', 't|Called it.', 't|{name} has blood on their hands.', 't|You monster, {name}.', 't|Thanks for nothing, {name}.', 't|Did you have to?',
 't|That\'s what you get for owning {stock}.', 't|Diversify, people.',
 'd|{stock} has CRASHED!', 'd|The bottom fell out!', 'd|Total wipeout!', 'd|Lights out for {stock}!', 'd|Fortunes lost in an instant!', 'd|Black Monday!',
 's|Kaboom.', 's|{stock} has left the building.', 's|Splat.', 's|Gone. Reduced to atoms.', 's|Press F for {stock}.', 's|The peg went to live on a farm.'
],
crash_me: [
 'f|There go my shares… it\'s fine. I\'m fine.', 'f|Easy come, easy go.', 'f|I\'ll rebuild.', 'f|Lesson learned. Maybe.',
 't|{name}, I will remember this.', 't|You owe me {stock}.', 't|Why would you do this to me?', 't|Revenge will be sweet, {name}.',
 't|I\'m putting this in my diary.', 't|We used to be friends, {name}.', 't|Unforgivable.',
 'd|NOOOOOO!', 'd|My beautiful shares!', 'd|Everything I had!', 'd|Betrayed!', 'd|Why, {stock}, WHY?',
 's|*sobs into cash tray*', 's|I\'m not crying, there\'s dust in my eye.', 's|My shares are in a better place now.', 's|I\'ll just eat ramen for a while.'
],
crash_none: [
 'f|A crash with no victims. Lucky us!', 'f|Phew, nobody owned it.', 'f|Dodged that one!', 'f|Fresh start for {stock} and no harm done.',
 't|Good thing nobody trusted {stock}.', 't|We all knew. We ALL knew.', 't|Smartest room in the world.',
 'd|The market collapses… and no one is hurt!', 'd|A miracle on the trading floor!',
 's|{stock} fell in the forest and nobody heard it.', 's|A very lonely crash.', 's|No shares were harmed in the making of this crash.'
],
near_split: [
 'f|{stock} is almost at two dollars!', 'f|So close to a split!', 'f|One more good roll for {stock}!', 'f|Split watch is ON.',
 't|Don\'t you dare roll {stock} down.', 't|Somebody\'s getting nervous.', 't|Careful now…',
 'd|The split is within reach!', 'd|The tension is unbearable!', 'd|One roll from glory!',
 's|{stock} can smell the top.', 's|Nearly there, little peg!', 's|Peg is on its tippy-toes.'
],
near_crash: [
 'f|{stock} is hanging by a thread.', 'f|Somebody save {stock}!', 'f|It\'s getting dicey for {stock}.', 'f|Sell while you can?',
 't|Anyone still holding {stock} is brave. Or silly.', 't|Get your popcorn ready.', 't|Who\'s going to push it over?',
 'd|{stock} teeters on the edge!', 'd|One more roll and it\'s over!', 'd|The abyss beckons!',
 's|{stock} is doing the limbo.', 's|Peg is basically in the basement.', 's|Hold on, little peg!'
],
par_up: [
 'f|Back over a dollar!', 'f|{stock} is back above par. Dividends are on!', 'f|Welcome back, {stock}.', 'f|Par and climbing!',
 't|About time.', 't|Took you long enough, {stock}.',
 'd|{stock} rises above the line!', 'd|Redemption!',
 's|{stock} is a dollar-plus now. Fancy.', 's|Peg crossed the gold line. Big day.'
],
par_down: [
 'f|Dipped under a dollar. Still time.', 'f|{stock} slips below par.', 'f|No dividends for {stock} for a bit.',
 't|Under a buck. Embarrassing.', 't|{stock} is in the bargain bin now.',
 'd|{stock} falls below the line!', 'd|The dividends dry up!',
 's|{stock} is a cheapskate now.', 's|Peg fell off the gold line.'
],
// ---------- standings ----------
leader_new: [
 'f|New leader! Congrats, {name}!', 'f|{name} takes the top spot!', 'f|Look who\'s on top!', 'f|Well played, {name}.',
 't|New sheriff in town.', 't|Enjoy it while it lasts.', 't|The view from the top is short-lived, {name}.', 't|Don\'t get comfy up there.',
 't|Watch your back, {name}.', 't|A target has appeared.', 't|Heavy is the head that wears the crown.',
 'd|A new champion rises!', 'd|The throne changes hands!', 'd|All hail {name}!', 'd|A coup on the trading floor!',
 's|{name} is wearing the paper crown now.', 's|King of the hill! Queen of the hill! Ruler of the hill!', 's|Someone get {name} a tiny trophy.'
],
leader_still: [
 'f|{name} is still out front.', 'f|Holding the lead, {name}.', 'f|Steady at the top.',
 't|Somebody stop {name}.', 't|This is getting boring, {name}.', 't|Let someone else win for once.', 't|Gang up on {leader}, everyone.',
 'd|An unstoppable dynasty!', 'd|Will no one challenge {leader}?',
 's|{leader} has been on top so long they put up curtains.', 's|{leader} is renting the top spot by the month.'
],
last_place: [
 'f|Hang in there, {name}!', 'f|Plenty of game left, {name}.', 'f|Comebacks are a thing!', 'f|Rooting for you, {name}.',
 't|Last place has a nice view of everyone else.', 't|Someone has to be last.', 't|Bottom of the barrel, {name}.',
 'd|From the depths, a hero must rise!', 'd|The underdog waits…',
 's|Last place gets a participation sticker.', 's|{name} is just lulling us into a false sense of security.'
],
comeback: [
 'f|What a comeback, {name}!', 'f|Look who\'s climbing!', 'f|Never count {name} out.', 'f|Big recovery!',
 't|Oh no. They\'re back.', 't|Who invited {name} back into this?', 't|I liked it better when you were losing.',
 'd|The comeback kid!', 'd|Rising from the ashes!', 'd|The tide turns!',
 's|{name} found the secret level.', 's|Plot twist!'
],
// ---------- roll context ----------
auto: [
 'f|The game rolled for you, {name}. Hope it\'s okay!', 'f|Auto-pilot roll!', 'f|Missed your turn, but the dice didn\'t.',
 't|{name} was napping.', 't|Asleep at the wheel, {name}?', 't|The game had to do it for you.', 't|Busy day, {name}?',
 'd|The machines have taken over!', 's|The dice got impatient.', 's|{name}\'s robot double rolled.'
],
bot: [
 'f|Nice one, computer.', 'f|Even the bots are rolling well.', 'f|Good roll, {name}.', 'f|Beep boop, nice roll.',
 't|Who programmed this thing?', 't|The robots are winning. Classic.', 't|Unplug {name}.', 't|I don\'t trust that machine.',
 'd|The machines are rising!', 'd|Rise of the robots!',
 's|01001110 01101001 01100011 01100101', 's|Does it compute, {name}?', 's|Robot go brrr.', 's|{name} needs a software update.'
],
// ---------- trading ----------
buy_big: [
 'f|Big buy, {name}!', 'f|Going big!', 'f|Bold move.', 'f|Conviction!', 'f|You really believe in {stock}.',
 't|Bold strategy.', 't|Hope you know something we don\'t.', 't|Hold my calculator.', 't|That\'s a lot of eggs in one basket.',
 'd|A whale enters the market!', 'd|All the chips on the table!',
 's|{name} bought half the warehouse.', 's|Big spender alert!', 's|Make it rain {stock}.'
],
buy_again: [
 'f|{stock} again? You must really like it.', 'f|Loyal to {stock}!', 'f|Stick with what you know.',
 't|{stock} again, {name}? Bold strategy.', 't|Creature of habit.', 't|Oil again, huh? I mean {stock}.', 't|Ever heard of other commodities, {name}?',
 't|Somebody has a favorite.', 't|One-trick pony.', 't|Shocking. Truly shocking. {stock} again.',
 'd|An unbreakable bond with {stock}!', 's|{name} and {stock}, sitting in a tree.', 's|{name} has a {stock} problem.', 's|At this point just marry {stock}.'
],
sell_all: [
 'f|Cashing out!', 'f|Taking profits. Smart.', 'f|Safe and sound in cash.',
 't|Running scared, {name}?', 't|Paper hands!', 't|Chicken!', 't|Bye bye, {stock}.', 't|Watch it go up the second you sold.',
 'd|A mass exodus!', 'd|Abandon ship!',
 's|{name} sold everything including the kitchen sink.', 's|Cash is king, apparently.'
],
dip_buy: [
 'f|Buying low. Smart!', 'f|Bargain hunter!', 'f|Brave buy below par.',
 't|Buying the dip or catching a falling knife?', 't|Bottom feeder!', 't|Living dangerously, {name}.',
 'd|Fortune favors the bold!', 's|Clearance aisle shopper.', 's|{name} loves a sale.'
],
no_trade: [
 'f|Holding steady.', 'f|Patience is a strategy too.', 'f|No changes. Confident!',
 't|Asleep at the trading desk?', 't|Couldn\'t decide, {name}?', 't|Analysis paralysis.',
 's|{name} is meditating.', 's|The trading desk is gathering dust.'
],
// ---------- commodity flavor (mixed in when that commodity is involved) ----------
gold: ['f|Gold never goes out of style.', 't|Gold bugs, assemble.', 'd|Gold fever!', 's|Shiny!', 's|All that glitters…', 'f|Pure gold, {name}.', 's|Somebody bite it to check.'],
silver: ['f|Silver lining!', 't|Always the bridesmaid, Silver.', 'd|Silver shines tonight!', 's|Hi-ho, Silver!', 's|Second place metal, first place feelings.', 'f|Silver\'s having a moment.'],
oil: ['f|Oil keeps things running.', 't|Oil again, huh?', 'd|Black gold!', 's|Slippery stuff.', 's|Texas tea!', 't|Oil and {name}, a messy combination.', 's|Drill, baby, drill.'],
grain: ['f|Grain feeds the nation.', 't|Daddy needs a new Grain silo.', 'd|The harvest comes in!', 's|Amber waves!', 's|Corny, but I like it.', 't|Somebody\'s farming.', 's|Grain gang!'],
bonds: ['f|Bonds: slow and steady.', 't|Bonds. How exciting.', 'd|Bonds to the moon!', 's|Bond. James Bond.', 's|The boring choice pays off.', 't|Grandpa\'s favorite.'],
ind: ['f|Industrials building something!', 't|Smokestacks and dreams.', 'd|The factories roar!', 's|Clank clank clank.', 's|Hard hats on!', 'f|Industry is booming.']
};

// Things to say as you roll. Picked before the dice land.
export const TAUNTS = [
 'f|Here goes nothing!', 'f|Wish me luck!', 'f|Fingers crossed.', 'f|Come on, big money!', 'f|Let\'s make it a good one.',
 'f|For the family!', 'f|This one\'s for everybody.', 'f|Good vibes only.', 'f|Lucky dice, don\'t fail me now.', 'f|Here\'s hoping!',
 'f|Let\'s see what the market thinks.', 'f|Easy does it.', 'f|Gentle roll, gentle roll…', 'f|Be nice to me, dice.', 'f|Gonna be a good day.',
 't|Watch this.', 't|This one\'s for you, {target}.', 't|Sorry in advance, {target}.', 't|Take notes, everyone.', 't|Hold my coffee.',
 't|Prepare to be amazed.', 't|Brace yourselves.', 't|Say goodbye to your lead, {leader}.', 't|Watch and learn, {target}.', 't|Hope you didn\'t need those shares, {target}.',
 't|Nothing personal, {target}.', 't|I\'ve been practicing.', 't|Pay attention, this is how it\'s done.', 't|I can feel it.', 't|Somebody\'s about to be sad.',
 't|{target}, look away.', 't|Your {theirs} isn\'t safe, {target}.', 't|Time to shake things up.', 't|Let\'s ruin someone\'s day.', 't|Don\'t blink.',
 't|Got a feeling about this one.', 't|The comeback starts now.', 't|Mama needs a new pair of shoes!', 't|Daddy needs a new Grain silo.', 't|Read \'em and weep.',
 'd|Fortune favors the bold!', 'd|The fate of the market rests in my hands!', 'd|By the power of the dice!', 'd|Destiny awaits!', 'd|Let the chips fall where they may!',
 'd|This is my moment!', 'd|Witness greatness!', 'd|Behold!', 'd|All or nothing!', 'd|It is written in the dice!',
 'd|Into the arena!', 'd|The bell tolls for thee, {target}.', 'd|Feel the power of the market!', 'd|Fear me, Wall Street!', 'd|To glory!',
 's|Bonds to the moon!', 's|{mine} to the moon!', 's|Roll roll roll your dice…', 's|Abracadabra!', 's|Bippity boppity profit!',
 's|Dice, dice, baby.', 's|*blows on dice*', 's|*kisses dice for luck*', 's|*shakes dice dramatically*', 's|I asked my cat. My cat said roll.',
 's|Yolo.', 's|Here comes the money train. Choo choo!', 's|Eenie meenie miney mo…', 's|Dice don\'t fail me now.', 's|The dice and I have an understanding.',
 's|I\'m wearing my lucky socks.', 's|Rolling with my eyes closed.', 's|Hold on, let me stretch first.', 's|My horoscope said today\'s the day.', 's|The pegs are scared of me.',
 's|Ka-ching incoming.', 's|Gimme gimme gimme.', 's|Big money, no whammies!', 's|Come to papa!', 's|Come to mama!',
 's|Peg, I am your father.', 's|Let\'s get this bread. And this Grain.', 's|Bank, please open the vault.', 's|Brrrr, cold dice.', 's|One, two, three, ROLL!'
];

// Automatic announcements the game posts itself.
export const ANNOUNCE = {
 first_lead: ['{name} takes the lead for the first time!', 'For the first time, {name} is out in front!', '{name} grabs the lead! First time all game.', 'New face at the top: {name}!'],
 lead_change: ['{name} takes the lead!', 'The lead changes hands: {name} is on top.', '{name} climbs into first place!', 'Look out, {name} is the new leader!', 'Move over, {prev}: {name} has the lead.'],
 baron: ['{name} is the {stock} Baron: biggest {stock} holder.', 'All hail {name}, ruler of {stock}!', '{name} has cornered the {stock} market.', '{name} owns more {stock} than anyone. {stock} Baron!'],
 buy_streak: ['{name} has bought {stock} {count} times in a row.', '{count} straight {stock} buys for {name}. Loyal!', '{name}\'s {stock} streak: {count} in a row.', '{name} just can\'t quit {stock}: {count} buys running.'],
 split: ['{stock} splits! Every holder\'s shares double.', 'Ding ding! {stock} hits $2.00 and splits.', '{stock} splits. Double shares for its fans!'],
 crash: ['{stock} crashes to zero. Holders lose every share.', 'Disaster! {stock} hits $0 and wipes out its holders.', '{stock} has crashed. It relists at $1.00.'],
 big_div: ['Big payday: {name} collects {amount} from {stock}!', '{name} pockets {amount} in {stock} dividends!', 'Cha-ching! {amount} to {name} from {stock}.'],
 chose: ['{name} has "Roll for me" turned on, so the game rolled for them.', 'The game rolled for {name}, who chose "Roll for me".'],
 auto: ['The clock ran out, so the game rolled for {name}.', 'Time\'s up! Auto-roll for {name}.', '{name}\'s turn timer expired. The dice rolled themselves.'],
 day_open: ['Market day {day} is open. Ring the bell!', 'The bell rings: market day {day} begins.', 'Market day {day}. Dice ready!'],
 trade_open: ['The market closes. Trading is open.', 'Closing bell! The trading desk is open.', 'That\'s the close. Time to trade.'],
 final: ['Final bell! The market is closed for good.', 'That\'s the final bell. Let\'s count the money.']
};

// End-of-game titles.
export const TITLES = {
 winner: ['Market Mogul', 'Tycoon of the Table', 'Top Dog of the Trading Floor'],
 dividends: ['Dividend Queen', 'Dividend King', 'Payday Collector'],
 crashes: ['Most Crashes Survived', 'Crash Test Dummy', 'Lives Dangerously'],
 trader: ['Busiest Trader', 'Can\'t Stop Trading', 'Day Trader'],
 gambler: ['Biggest Gambler', 'All-In Artist', 'High Roller'],
 splits: ['Split Specialist', 'Double Trouble'],
 last: ['Best Sport', 'Most Room to Grow', 'Future Comeback Kid'],
 cautious: ['Cash Is King', 'Slow and Steady', 'Vault Keeper'],
 steady: ['Steady Hand', 'Cool Customer', 'Calm in the Storm'],
 shorts: ['Bear Hunter', 'Shadow Trader', 'Down Is Up']
};
export const BADGE = { winner: '👑', dividends: '💰', crashes: '💥', trader: '📊', gambler: '🎲', splits: '✨', last: '🌱', cautious: '🏦', steady: '🧭', shorts: '🐻' };


// ---------- more lines (merged into LINES above) ----------
const MORE = {
up: ['f|Look at {stock} go!', 'f|That\'s the spirit, {stock}.', 'f|Ticking up nicely.', 'f|Good news for somebody.', 'f|I\'ll take it!', 'f|Onward and upward, {name}.',
 'f|A little sunshine on the board.', 'f|Up is good. Up is great.', 't|Don\'t get used to it.', 't|Fine, that was okay.', 't|Somebody pinch me, {name} rolled well.',
 't|The dice are clearly broken.', 't|Even I could roll that.', 't|Barely counts, {name}.', 'd|The rally begins!', 'd|Hope rises with {stock}!',
 'd|Feel that momentum!', 's|{stock} is doing a happy dance.', 's|Peg did a push-up.', 's|Up, up and away!', 's|Tiny hop, big dreams.', 's|The peg says hi from up here.'],
up_big: ['f|Monster roll!', 'f|Now you\'re cooking, {name}.', 'f|That\'s how it\'s done!', 'f|Wow, {stock}!', 't|Leave some luck for the rest of us.',
 't|Unfair. Completely unfair.', 't|I demand a recount.', 't|You\'re only doing this because I\'m watching.', 'd|Unbelievable!', 'd|Sound the trumpets!',
 'd|A roll for the history books!', 's|Somebody stop that peg, it\'s gonna hit the ceiling.', 's|Peg got a jetpack.', 's|To infinity and beyond!', 's|Boing boing boing boing!'],
down: ['f|No big deal.', 'f|Prices go up, prices go down.', 'f|Still plenty of game left.', 'f|A little correction.', 'f|We\'ve seen worse.',
 't|Nice going.', 't|Well that was unhelpful.', 't|Thanks a lot, {name}.', 't|I\'ll remember that one.', 't|Are you working for the bears, {name}?',
 'd|The storm clouds gather…', 'd|A sad day for {stock}.', 'd|Weep for {stock}.', 's|{stock} stubbed its toe.', 's|Down the slide we go!', 's|Peg took the stairs. Down.', 's|Oopsie.'],
down_big: ['f|Yikes. Chin up!', 'f|That was a big one.', 'f|Big drop, big buying opportunity.', 't|My shares! My beautiful shares!', 't|That was personal.',
 't|Did {stock} insult your mother, {name}?', 't|I want a refund.', 'd|Catastrophe!', 'd|The ground trembles!', 'd|The bears feast tonight!',
 's|{stock} fell off the roof.', 's|Peg took the express elevator down.', 's|Wheeeee… splat.', 's|That peg needs a helmet.'],
div: ['f|Free money!', 'f|Dividend day is the best day.', 'f|Everybody holding {stock} just got paid.', 'f|Sweet payout!', 'f|That\'s what holding is for.',
 't|Don\'t let it go to your head.', 't|Big shot.', 't|Some of us have bills too, you know.', 't|Spread the love.', 'd|The treasury opens!',
 'd|Riches beyond measure!', 'd|The coins fly!', 's|Coin shower!', 's|I\'m drowning in second-hand excitement.', 's|Buy yourself something nice.', 's|Pocket jingles intensify.'],
div_me: ['f|Pleasure doing business with you, {name}.', 'f|You\'re the best, {name}!', 'f|Money in my pocket!', 'f|Ooh, that\'s mine!', 'f|My cash tray says thanks.',
 't|I\'d like to thank the dice, my shares, and myself.', 't|See? I know what I\'m doing.', 't|Keep rolling like that, {name}.', 'd|Wealth flows to me!',
 'd|Glory to the shareholders!', 's|I\'m doing the money dance.', 's|Fancy dinner tonight. Fancy for me, anyway.', 's|Coins! In MY tray!', 's|Ka-ching, baby!'],
div_none: ['f|Well, that was a waste.', 'f|Nobody home at {stock}.', 'f|Somebody grab some {stock}!', 't|That\'s on all of us.', 't|Nobody wanted {stock}? Nobody?',
 't|We left money on the table. Literally.', 'd|An empty vault and a full dividend!', 's|The dividend is wandering around looking for an owner.', 's|Free money, nobody home.', 's|Ding dong, dividend delivery! … Hello?'],
div_below_par: ['f|Close, but rules are rules.', 'f|Next time, {stock}.', 'f|Get {stock} over a dollar and try again.', 't|Ha! Nope.', 't|Rejected!',
 't|So close, yet so broke.', 'd|The bank says NO!', 'd|Cruel fate!', 's|Dividend.exe has stopped working.', 's|The coins got cold feet.', 's|Not enough dollars for dollars.'],
split: ['f|Doubled up!', 'f|What a milestone for {stock}!', 'f|Cheers to the {stock} holders!', 'f|Look at that split!', 't|I\'m happy for you. Really. Mostly.',
 't|Rub it in, why don\'t you.', 't|Of course it splits the one time I sold.', 'd|The heavens open!', 'd|Fireworks on the trading floor!', 'd|Legendary!',
 's|Peg hit the ceiling and bounced back to a dollar.', 's|Two for one! Like a sale!', 's|Double the fun!', 's|Cell division, but for money.'],
split_me: ['f|Thank you, thank you, thank you!', 'f|Best day ever!', 'f|Couldn\'t have done it without you, {name}.', 't|I\'d like to thank the academy.',
 't|Envy me.', 't|I\'m a genius. It\'s official.', 'd|My shares multiply!', 'd|I am the market!', 's|My shares are having twins!', 's|I\'m doing cartwheels. In my head.'],
split_none: ['f|A split for nobody. Let\'s all buy {stock} now.', 't|All that and nobody profits. Beautiful.', 't|We are terrible at this.', 'd|A tree falls, and no shareholder hears it!',
 's|The split went to the bank\'s goldfish.', 's|{stock} threw a party and nobody came.'],
crash: ['f|Oof. That hurts to watch.', 'f|Sending hugs to {stock} holders.', 'f|It\'ll come back stronger.', 't|Shoulda sold, folks.', 't|Absolute carnage.',
 't|{name} really said "not today, {stock}."', 't|And THAT is why I don\'t own {stock}.', 'd|The end of an era!', 'd|The market weeps!', 'd|Fallen, fallen is {stock}!',
 's|{stock} went to find itself.', 's|Peg vanished. Magic trick!', 's|Poof!', 's|{stock} hit the reset button.'],
crash_me: ['f|Well, that\'s one way to simplify my portfolio.', 'f|At least I still have cash.', 't|I\'m filing a complaint, {name}.', 't|This means war, {name}.',
 't|Watch your back, {name}.', 'd|My empire crumbles!', 'd|All is lost!', 'd|Ruined! Utterly ruined!', 's|My shares went to shares heaven.', 's|I\'ll just stare at the wall for a bit.', 's|Who needs {stock} anyway. *sniff*'],
crash_none: ['f|Nobody got hurt. Phew.', 'f|A harmless crash. If only they were all like that.', 't|Wise traders, all of us.', 's|{stock} crashed in an empty room.', 's|Crash with zero witnesses.'],
near_split: ['f|Come on, {stock}, you can do it!', 'f|Almost there!', 't|Somebody\'s sweating.', 't|Don\'t jinx it.', 'd|Glory is near!', 's|{stock} can see the finish line.', 's|Peg is reaching for the cookie jar.'],
near_crash: ['f|Hold on, {stock}!', 'f|It\'s not over yet!', 't|Anyone want to buy {stock} cheap? No?', 't|Who\'s brave enough to hold?', 'd|Doom approaches!', 's|{stock} is hanging off a cliff by one finger.', 's|Peg is scraping the floor.'],
leader_new: ['f|Top of the board, {name}!', 'f|You earned it, {name}.', 'f|Wow, {name} is number one!', 't|Somebody knock {name} down a peg.', 't|Get comfortable. Not too comfortable.',
 't|Your reign begins. And probably ends soon.', 'd|The crown passes!', 'd|Long live {name}!', 's|{name} gets the big chair now.', 's|{name}, you have to buy snacks now. Leader rules.'],
leader_still: ['f|Still number one, {name}.', 'f|Impressive run, {leader}.', 't|We get it, {leader}, you\'re winning.', 't|Somebody do something about {leader}.',
 'd|The dynasty continues!', 's|{leader} has the top spot on lockdown.', 's|{leader} owns the penthouse.'],
last_place: ['f|Still in it, {name}!', 'f|One good split and you\'re back.', 't|Nowhere to go but up!', 't|Someone has to hold the board up.', 'd|The underdog bides their time!', 's|{name} is saving their luck for later.', 's|Last place: great view of everyone\'s backs.'],
comeback: ['f|Way to fight back, {name}!', 'f|The climb is real!', 't|Uh oh, {name} woke up.', 't|Didn\'t see that coming.', 'd|Back from the brink!', 's|{name} drank a whole pot of coffee.', 's|Comeback season!'],
auto: ['f|No worries, {name}, the dice covered for you.', 't|The dice did your homework, {name}.', 't|Roll call! {name}? {name}? … Auto-roll.', 's|The dice rolled themselves. Spooky.', 's|{name} was out getting milk.'],
bot: ['f|The computer is pretty good at this.', 't|Robots, man.', 't|Show some mercy, machine.', 'd|The algorithm strikes!', 's|Beep beep, coming through.', 's|{name} calculated that. Probably.', 's|Is {name} even trying? Can it try?'],
buy_big: ['f|That\'s a statement buy.', 'f|Love the confidence.', 't|Somebody\'s feeling rich.', 't|Big spender!', 't|You know prices go down too, right?', 'd|The market trembles at this purchase!', 's|{name} cleaned out the store.', 's|That\'s a lot of {stock}.'],
buy_again: ['f|Consistency!', 'f|You know what you like.', 't|Again?!', 't|Get a new hobby, {name}.', 't|We\'re sensing a pattern.', 's|{name} has {stock} posters on the wall.', 's|{stock} fan club president: {name}.'],
sell_all: ['f|Locking it in. Smart.', 'f|Clean slate!', 't|Scaredy-cat!', 't|Bet it goes up now.', 'd|The great sell-off!', 's|{name} is hiding money under the mattress.', 's|Garage sale!'],
dip_buy: ['f|Love a good deal.', 'f|Buy low, sell high!', 't|Bold. Possibly foolish.', 't|Hope you know something, {name}.', 'd|Contrarian genius… or madness?', 's|Bargain bin diving!'],
no_trade: ['f|Steady hands.', 'f|Happy with what you\'ve got.', 't|Nothing? Really?', 't|Too scared to trade, {name}?', 's|{name} took a nap at the desk.', 's|The trading desk misses you.'],
gold: ['f|Gold is solid.', 't|Gold digger!', 'd|The golden age!', 's|Bling bling.'],
silver: ['f|Silver is sneaky good.', 't|Silver, really?', 'd|Silver surges!', 's|Shiny, but cheaper.'],
oil: ['f|Oil is pumping!', 't|Slick move.', 'd|Gusher!', 's|Glug glug glug.'],
grain: ['f|Good harvest!', 't|Grain? Wheat a minute…', 'd|The fields are golden!', 's|Bread money!'],
bonds: ['f|Safe and sound.', 't|Snoozefest.', 'd|The bonds awaken!', 's|Shaken, not stirred.'],
ind: ['f|Industrials on the move!', 't|Get your hard hat, {name}.', 'd|Steel and fire!', 's|Beep beep, forklift coming through.']
};
for (const [k, v] of Object.entries(MORE)) LINES[k] = (LINES[k] || []).concat(v);
const MORE_TAUNTS = [
 'f|Rooting for everybody. Mostly me.', 'f|May the best trader win.', 'f|Here\'s to a good roll for all of us.', 'f|Gonna be a nice one, I can tell.', 'f|Good luck to me!',
 't|You\'re all gonna regret this.', 't|Clear the board, I\'m coming through.', 't|{leader}, enjoy your last few minutes on top.', 't|Hide your {theirs}, {target}.', 't|Taking requests. Kidding. I\'m not.',
 't|You\'ve had your fun. My turn.', 't|Ready to be humbled, {target}?', 't|I\'m about to change everything.', 't|Watch me move the market.', 't|Professional at work.',
 'd|The market bends to my will!', 'd|Tremble, traders!', 'd|Cue the dramatic music!', 'd|The die is cast!', 'd|Fortune, smile upon me!',
 's|Rubbing my lucky rabbit foot.', 's|Hold my juice box.', 's|Dice, do a flip!', 's|Shake shake shake…', 's|Rolling like a boss. A small boss.',
 's|Is this thing on?', 's|My grandma rolls better than this. Watch.', 's|Gonna roll a Gold, I can feel it in my bones.', 's|Spin to win!', 's|I hereby summon a dividend.'
];
TAUNTS.push(...MORE_TAUNTS);
// lines about what you own ({mine}) and what the player you're teasing owns ({theirs})
TAUNTS.push(
 't|Nice {theirs} you\'ve got there, {target}. Shame if something happened to it.', 't|{target}, your {theirs} is looking nervous.',
 't|Sell your {theirs} while you can, {target}.', 't|My {mine} is better than your {theirs}, {target}.', 't|Say goodbye to your {theirs}, {target}.',
 't|{theirs}? Really, {target}? Bold choice.', 't|Your {theirs} is going down, {target}.', 'd|{target}\'s {theirs} trembles!',
 's|{target}\'s {theirs} just felt a chill.', 'f|Come on, {mine}, do me proud.', 't|Come on, {mine}, make me rich!', 'd|My {mine} shall rise!',
 's|{mine}, I believe in you.', 's|Sending good vibes to my {mine}.', 'f|Big day for {mine}, I can feel it.', 'd|Rise, my {mine}! RISE!',
 's|Daddy needs a new {mine} silo.', 'f|Here\'s to my {mine} and everyone else\'s too.'
);


LINES.any = [
 'f|Good game so far!', 'f|This is fun.', 'f|Love this family.', 'f|What a market!', 'f|Great roll, {name}.', 'f|Interesting…', 'f|Well played.',
 'f|I\'m enjoying this.', 'f|Nice!', 'f|Ooh!', 'f|Hi everyone!', 'f|Miss you all!', 'f|Who\'s winning? Asking for me.',
 't|Hmm.', 't|Sure, {name}. Sure.', 't|Suspicious.', 't|I\'m watching you, {name}.', 't|Not impressed.', 't|Meh.', 't|I\'ve seen better.',
 't|You call that a roll?', 't|Yawn.', 't|Okay, okay.', 'd|Gasp!', 'd|Whoa!', 'd|Wow!', 'd|Incredible!', 'd|I can\'t look!', 'd|The drama!',
 's|lol', 's|😂', 's|👀', 's|🔥', 's|💸', 's|📈', 's|📉', 's|🎲', 's|🐂', 's|🐻', 's|🤑', 's|😱', 's|🙃'
];
ANNOUNCE.lead_change.push('{name} storms into first!', 'There\'s a new name at the top: {name}.');
ANNOUNCE.baron.push('{stock} Baron alert: {name} holds the most.');
ANNOUNCE.day_open.push('Market day {day}. Let\'s roll!', 'Rise and shine, traders. Market day {day} is here.');
ANNOUNCE.trade_open.push('Bell\'s rung. Buy low, sell high!', 'The dice rest. The traders awaken.');

// ---------- helpers ----------
export function fill(text, vars) {
  return text.replace(/\{(\w+)\}/g, (m, k) => vars && vars[k] != null && vars[k] !== '' ? vars[k] : (k === 'target' ? 'everyone' : k === 'leader' ? 'the leader' : m));
}
const parse = s => { const i = s.indexOf('|'); return { tone: s.slice(0, i), text: s.slice(i + 1) }; };
export function lineId(tag, i) { return tag + ':' + i; }

// Tags for a roll event, as seen by viewer seat `me` (or -1). `ev` is a roll payload.
export function tagsForRoll(ev, me) {
  const t = [];
  const held = ev.snap && me >= 0 && ev.snap.players[me] ? (ev.snap.players[me].h[ev.k] || 0) > 0 : false;
  if (ev.type === 'div') t.push(ev.holders && ev.holders.some(h => h.i === me) ? 'div_me' : (ev.holders && ev.holders.length ? 'div' : 'div_none'));
  else if (ev.type === 'nodiv') t.push('div_below_par');
  else if (ev.type === 'split') { t.push(held ? 'split_me' : (ev.anyHeld ? 'split' : 'split_none')); }
  else if (ev.type === 'crash') { t.push(held ? 'crash_me' : (ev.anyHeld ? 'crash' : 'crash_none')); }
  else {
    const up = ev.a === 'up';
    t.push(up ? (ev.m === 20 ? 'up_big' : 'up') : (ev.m === 20 ? 'down_big' : 'down'));
    if (up && ev.to >= 180) t.push('near_split');
    if (!up && ev.to <= 20) t.push('near_crash');
    if (up && ev.from < 100 && ev.to >= 100) t.push('par_up');
    if (!up && ev.from >= 100 && ev.to < 100) t.push('par_down');
  }
  if (ev.leaderNew) t.push('leader_new');
  if (ev.auto) t.push('auto');
  if (ev.bot) t.push('bot');
  t.push(ev.k, 'any');
  return t;
}
export function tagsForTrades(ev) {
  const t = [];
  if (!ev.list || !ev.list.length) return ['no_trade', 'any'];
  const own = ev.list.filter(x => !x.short); if (!own.length) return ['any'];
  const buys = own.filter(x => x.q > 0), sells = own.filter(x => x.q < 0);
  if (ev.again) t.push('buy_again');
  if (buys.some(x => x.v >= 250000)) t.push('buy_big');
  if (buys.some(x => x.p < 100)) t.push('dip_buy');
  if (sells.length && ev.soldOut) t.push('sell_all');
  if (!t.length) t.push(buys.length ? 'buy_big' : 'sell_all');
  const k = (buys[0] || sells[0]).k; t.push(k, 'any');
  return t;
}

// Pick n suggestions for a list of tags, mixing tones and skipping recently seen ids.
export function suggest(tags, vars, n = 5, seen = new Set(), rng = Math.random) {
  const pool = [];
  tags.forEach((tag, ti) => (LINES[tag] || []).forEach((s, i) => {
    const id = lineId(tag, i); const { tone, text } = parse(s);
    pool.push({ id, tone, text: fill(text, vars), w: (ti === 0 ? 3 : ti === 1 ? 2 : 1) * (seen.has(id) ? 0.05 : 1) });
  }));
  if (!pool.length) return [];
  const out = [], tones = new Set();
  for (let guard = 0; out.length < n && guard < 400 && pool.length; guard++) {
    const tot = pool.reduce((a, x) => a + x.w, 0); let r = rng() * tot, j = 0;
    while (j < pool.length - 1 && (r -= pool[j].w) > 0) j++;
    const x = pool[j];
    if (tones.has(x.tone) && tones.size < 4 && out.length < 4 && guard < 200) continue;
    out.push(x); tones.add(x.tone); pool.splice(j, 1);
  }
  return out;
}
export function tauntOptions(vars, n = 5, seen = new Set(), rng = Math.random) {
  const pool = TAUNTS.map((s, i) => ({ id: 'taunt:' + i, ...parse(s) }))
    .filter(x => (x.text.match(/\{(\w+)\}/g) || []).every(m => vars[m.slice(1, -1)]));
  const out = [], tones = new Set();
  for (let guard = 0; out.length < n && guard < 300 && pool.length; guard++) {
    const j = Math.floor(rng() * pool.length), x = pool[j];
    if (seen.has(x.id) && guard < 150) continue;
    if (tones.has(x.tone) && tones.size < 4 && guard < 100) continue;
    out.push({ ...x, text: fill(x.text, vars) }); tones.add(x.tone); pool.splice(j, 1);
  }
  return out;
}
export function pick(list, vars, rng = Math.random) { return fill(list[Math.floor(rng() * list.length)], vars); }
export function countLines() {
  return Object.values(LINES).reduce((a, l) => a + l.length, 0) + TAUNTS.length
    + Object.values(ANNOUNCE).reduce((a, l) => a + l.length, 0) + Object.values(TITLES).reduce((a, l) => a + l.length, 0);
}
