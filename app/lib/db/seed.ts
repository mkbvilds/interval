import type { title } from "./schema";

// Sample films so a fresh install isn't empty: Blender Foundation open movies
// (Creative Commons Attribution), streamed from Wikimedia Commons. They can be
// removed in one click from Settings once your own library is in.


const COMMONS = "https://upload.wikimedia.org/wikipedia/commons";

function commons(path: string, stillAt: number) {
  const file = path.split("/").pop()!;
  return {
    backdropUrl: `${COMMONS}/thumb/${path}/1920px-seek%3D${stillAt}-${file}.jpg`,
    frameUrlTemplate: `${COMMONS}/thumb/${path}/250px-seek%3D{t}-${file}.jpg`,
    videoUrl: `${COMMONS}/transcoded/${path}/${file}.720p.vp9.webm`,
    source: "web",
  };
}

export const seedTitles: (typeof title.$inferInsert)[] = [
  {
    id: "sintel",
    name: "Sintel",
    year: 2010,
    maturity: "12",
    durationSec: 888,
    genres: ["Fantasy", "Adventure", "Animation"],
    directors: ["Colin Levy"],
    cast: ["Halina Reijn"],
    logline: "She raised a dragon. Then the dragon was taken.",
    synopsis:
      "A lone young woman crosses snowfields, cities and swamps looking for the baby dragon she once rescued and raised. The closer she gets, the less sure she is of what she will find.",
    credit: "CC BY 3.0 · Blender Foundation",
    previewAtSec: 62,
    featured: true,
    boost: 5,
    status: "ready",
    ...commons("f/f1/Sintel_movie_4K.webm", 60),
  },
  {
    id: "tears-of-steel",
    name: "Tears of Steel",
    year: 2012,
    maturity: "12",
    durationSec: 734,
    genres: ["Science fiction", "Action", "Live action"],
    directors: ["Ian Hubert"],
    cast: ["Derek de Lint", "Sergio Hasselbaink"],
    logline: "To save the world, they have to replay a breakup.",
    synopsis:
      "In a future Amsterdam overrun by robots, a band of scientists and soldiers stage a desperate plan: recreate the moment a relationship ended, and hope it changes everything that followed.",
    credit: "CC BY 3.0 · Blender Foundation",
    previewAtSec: 190,
    featured: true,
    boost: 4,
    status: "ready",
    ...commons("1/10/Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm", 200),
  },
  {
    id: "spring",
    name: "Spring",
    year: 2019,
    maturity: "PG",
    durationSec: 464,
    genres: ["Fantasy", "Animation", "Family"],
    directors: ["Andy Goralczyk"],
    cast: [],
    logline: "A shepherd girl and her dog wake the forest.",
    synopsis:
      "A shepherd girl and her dog face ancient spirits in a dark forest, so that the cycle of life can carry on and winter can finally give way.",
    credit: "CC BY 4.0 · Blender Foundation",
    previewAtSec: 300,
    featured: true,
    boost: 3,
    status: "ready",
    ...commons("a/a5/Spring_-_Blender_Open_Movie.webm", 330),
  },
  {
    id: "cosmos-laundromat",
    name: "Cosmos Laundromat",
    year: 2015,
    maturity: "12",
    durationSec: 731,
    genres: ["Comedy", "Fantasy", "Animation"],
    directors: ["Mathieu Auvray"],
    cast: [],
    logline: "A sheep who has given up meets a salesman who has not.",
    synopsis:
      "On a desolate island, Franck, a sheep tired of life, meets a strange salesman who offers him the gift of a lifetime: any life he wants. There is a catch, and it is a big one.",
    credit: "CC BY 4.0 · Blender Foundation",
    previewAtSec: 400,
    boost: 2.5,
    status: "ready",
    ...commons("3/36/Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm", 420),
  },
  {
    id: "big-buck-bunny",
    name: "Big Buck Bunny",
    year: 2008,
    maturity: "G",
    durationSec: 635,
    genres: ["Comedy", "Animation", "Family"],
    directors: ["Sacha Goedegebure"],
    cast: [],
    logline: "Three bullies picked the wrong rabbit.",
    synopsis:
      "A big, gentle rabbit enjoys a quiet morning in the meadow until three rodents start tormenting the forest's smaller creatures. He has had enough, and he has a plan.",
    credit: "CC BY 3.0 · Blender Foundation",
    previewAtSec: 100,
    boost: 2,
    status: "ready",
    ...commons("c/c0/Big_Buck_Bunny_4K.webm", 120),
  },
  {
    id: "elephants-dream",
    name: "Elephants Dream",
    year: 2006,
    maturity: "PG",
    durationSec: 658,
    genres: ["Science fiction", "Surreal", "Animation"],
    directors: ["Bassam Kurdali"],
    cast: ["Tygo Gernandt", "Cas Jansen"],
    logline: "Two men inside a machine that never ends.",
    synopsis:
      "Proog guides the young Emo through an endless, shifting machine he insists he understands. Emo starts to suspect the machine is not what Proog says it is. The first open movie ever made.",
    credit: "CC BY 2.5 · Blender Foundation",
    previewAtSec: 300,
    boost: 1,
    status: "ready",
    ...commons("a/a2/Elephants_Dream_%282006%29.webm", 320),
  },
  {
    id: "caminandes-llama-drama",
    name: "Caminandes: Llama Drama",
    year: 2013,
    maturity: "G",
    durationSec: 90,
    genres: ["Comedy", "Animation", "Family"],
    directors: ["Pablo Vazquez"],
    cast: [],
    logline: "Koro wants the grass across the road.",
    synopsis:
      "In Patagonia, Koro the llama has his eye on the grass on the other side of the road. Getting there is harder than it looks.",
    credit: "CC BY 3.0 · Blender Foundation",
    previewAtSec: 20,
    boost: 1.5,
    status: "ready",
    ...commons("d/d0/Caminandes-_Llama_Drama_-_Short_Movie.ogv", 55),
  },
];

export const SAMPLE_IDS = seedTitles.map((t) => t.id);
