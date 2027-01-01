// Dolch sight word lists with kid-friendly example sentences (ocean themed where possible).

export const DOLCH_PREK: Record<string, string> = {
  a: 'I see a fish.', and: 'Gugu and Jelly swim.', away: 'The crab ran away.', big: 'The whale is big.',
  blue: 'The sea is blue.', can: 'I can swim.', come: 'Come and play!', down: 'The shell sank down.',
  find: 'Can you find the pearl?', for: 'This shell is for you.', funny: 'The octopus is funny.',
  go: 'Let us go swim.', help: 'I help my friend.', here: 'Come here, Gugu.', I: 'I like the sea.',
  in: 'The fish is in the water.', is: 'Gugu is happy.', it: 'I found it!', jump: 'Dolphins jump high.',
  little: 'The little fish swims.', look: 'Look at the star!', make: 'We make bubbles.', me: 'Play with me.',
  my: 'This is my shell.', not: 'It is not a shark.', one: 'I have one pearl.', play: 'We play all day.',
  red: 'The crab is red.', run: 'I run on the beach.', said: 'Gugu said hello.', see: 'I see a turtle.',
  the: 'The sea is big.', three: 'I see three fish.', to: 'We swim to the reef.', two: 'Two seals nap.',
  up: 'Bubbles go up.', we: 'We are friends.', where: 'Where is the crab?', yellow: 'The sun is yellow.',
  you: 'I like you.',
};

export const DOLCH_K: Record<string, string> = {
  all: 'All the fish swim.', am: 'I am happy.', are: 'We are in the sea.', at: 'Look at me.',
  ate: 'The turtle ate.', be: 'Be kind.', black: 'The seal is black.', brown: 'The crab is brown.',
  but: 'It is small but fast.', came: 'Gugu came to play.', did: 'I did it!', do: 'What do you see?',
  eat: 'Fish eat food.', four: 'I see four stars.', get: 'Get the pearl.', good: 'Good job!',
  have: 'I have a shell.', he: 'He can swim.', into: 'Jump into the water.', like: 'I like Gugu.',
  must: 'We must be nice.', new: 'I have a new shell.', no: 'No sharks here.', now: 'Swim now!',
  on: 'The crab is on a rock.', our: 'This is our reef.', out: 'The fish came out.', please: 'Please help me.',
  pretty: 'The coral is pretty.', ran: 'The crab ran.', ride: 'I ride on Gugu.', saw: 'I saw a whale.',
  say: 'Say hello!', she: 'She is my friend.', so: 'It is so big!', soon: 'See you soon.',
  that: 'That is a starfish.', there: 'There is Gugu.', they: 'They swim fast.', this: 'This is fun.',
  too: 'I want to swim too.', under: 'The fish is under the rock.', want: 'I want a pearl.', was: 'It was fun.',
  well: 'You did well.', went: 'We went to the reef.', what: 'What is that?', white: 'The shell is white.',
  who: 'Who is there?', will: 'I will swim.', with: 'Swim with me.', yes: 'Yes, I can!',
};

export const PREK_WORDS = Object.keys(DOLCH_PREK);
export const K_WORDS = Object.keys(DOLCH_K);
export const sentenceFor = (w: string) => DOLCH_PREK[w] ?? DOLCH_K[w] ?? '';
