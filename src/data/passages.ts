import type { TestLanguage, TestMode } from "@/types/typing";

/**
 * Passage pools per language. Every passage is lowercase with no
 * punctuation, no numbers and no symbols — only letters and spaces.
 *
 * - `short` (150–400 chars) feeds the 15/30/60s modes; entries of 300+
 *   chars are preferred for 60s so fast typists do not run out of text.
 * - `long` (600–900 chars) feeds the 120s mode for the same reason.
 */
const EN_SHORT: readonly string[] = [
  "the morning feels calm and the sky looks beautiful today so i want to walk outside with no hurry while the air is still cool and the streets are quiet and empty",
  "i like spending time in quiet places with good music because it helps me think and makes the day feel slower in a nice way when everything else moves too fast",
  "sometimes a simple day can become a great memory if you notice the small things like warm light on the floor or a friend who laughs at your jokes for no reason",
  "the weather is nice and i want to enjoy the afternoon by the window with a cold drink and nothing urgent on my mind for a few quiet hours while the sun moves slowly across the room",
  "a good day does not need a big plan you can wake up slowly make something to eat and take a short walk without checking the time every few minutes the small habits are what make a week feel light and easy when you look back at it later you will remember how the light looked and how calm the street felt more than anything you actually did",
  "reading before bed helps me slow down after a long day and even a few pages are enough to make my thoughts feel quieter when the lights go off and the house is finally still",
  "my friend and i often take long walks with no destination and we just talk about whatever comes to mind until the sun starts to go down and we head home tired but happy",
  "cooking at home is one of the simplest ways to feel better when the day has been rough you chop a few things the kitchen smells nice and suddenly the evening feels like yours again you do not need a fancy recipe just something warm and easy that you can make without thinking too hard about it and eat slowly",
  "i keep a small notebook on my desk and write one line each night about the best part of the day and after a month it is nice to read and remember how much good stuff actually happened",
  "the city sounds different early in the morning before the traffic and i like opening the window just to hear how quiet it can be when the whole place is still waking up",
  "walking without headphones is something i started doing last year and it changed how i see my own street you hear birds you hear doors you hear people talking in rooms you pass and the walk becomes a small adventure instead of just a way to get somewhere fast i still love music but some days the world is enough on its own",
  "when it rains i stay inside make tea and watch the drops move down the glass and the whole afternoon feels soft and slow in the best way and i never feel guilty about doing nothing",
  "a short nap in the afternoon can fix almost anything and twenty minutes on the sofa with the curtain half closed is pure rest and the rest of the day feels brand new again",
  "i think everyone should learn one thing that keeps their hands busy like drawing or fixing small things or playing an instrument because when your hands are busy your mind finally gets a break and you stop replaying the same worries over and over after a while you get better at it too and that quiet progress feels really good",
  "the best conversations happen late at night when nobody is in a hurry and you can say the honest thing without checking the clock first and just let the talk wander",
  "plants on the desk make the room feel alive and watching a new leaf open is the slowest and most satisfying show on earth and it costs nothing but a little water each week",
  "i like buying fruit from the small market near my house because the seller knows what is good that week and always throws in one extra apple without making a big deal about it at all",
  "rest is not a reward for finishing everything because there will always be one more thing to do if you wait for the list to end you will wait forever so you plan the rest first and fit the work around it that sounds backwards but it is the only way i have found to stay healthy and still get things done over time",
  "sunday mornings are for slow breakfasts and old playlists and nobody is allowed to ask about work or plans before noon at all and the coffee just sits there getting cold",
  "i started going to bed at the same time every night and after two weeks my mornings stopped feeling like a fight with the alarm and i actually wake up before it rings",
  "there is a tree on my way to work that changes every season and i have started timing my day by it when it is green the days are long when it is bare the mornings are cold and grey and somehow knowing that makes the whole year feel easier to hold like it is one story instead of a hundred random days in a row",
  "writing a message and waiting for a reply is a small kind of suspense that never gets old no matter how old you get and the smile always arrives first",
  "my favourite spot in the house is the chair by the window where the sun lands in the afternoon and everything feels twice as warm even when the heating is off in the middle of winter",
  "sometimes i take the long way home just to avoid ending the day too quickly and the extra ten minutes feel like a small gift i give myself with no reason needed at all",
  "a clean desk does something strange to the brain you sit down and the work feels possible instead of heavy you know exactly where to start and the first ten minutes stop being the hardest part of the whole day i am not tidy in general but i clear this one surface every night before i close the laptop",
  "the smell of fresh bread from the bakery on the corner is the fastest way to make a boring errand feel like a small adventure and i never leave without buying one",
  "i keep telling myself i will learn to draw properly and one day i will but for now stick figures in the margin are enough to make the meeting feel shorter than it is",
  "good sleep is the base of everything and when it breaks the whole week falls apart with it so i guard it like an appointment i do not answer loud messages after ten i do not drink coffee late and i keep the room dark and cool and after a few careful weeks the days start to line up again on their own",
  "the bus at night has a different mood everyone is quiet the windows are black and the city slides past like a film with no sound and i always hope my stop comes a little later",
  "i like when a stranger smiles at something i said and then we both pretend it did not happen and continue the conversation as if nothing at all occurred",
];

const EN_LONG: readonly string[] = [
  "there is a quiet joy in learning a city on foot after a few weeks you know which corner has the best light in the morning which shop opens early and which street smells like bread at seven you start to take the same turns without thinking and the route becomes part of your body instead of your head people who drive everywhere miss this small map that grows inside you and the slow discovery of a place that never really stops changing even when you are sure you already know it all by heart the best cities are the ones that keep giving you one more hidden thing to notice a painted door a quiet courtyard a cat that always sits on the same wall and none of it shows up on any map you can carry in your pocket",
  "morning routines are boring to talk about but they quietly decide how the rest of the day feels when the first hour is calm the whole day seems to follow and when the first hour is chaos you spend the next ten trying to find the floor again i am not strict about it i just do the same few things in the same order and let my body wake up at its own speed some coffee some light some quiet no screens for a while and the day has a much better chance of going right before anything even starts to happen at all the small ritual is the point and not the checklist and nobody has to see it or praise it for it to work its quiet magic every single morning",
  "friendship is mostly made of small repeated moments instead of big dramatic promises it is the message that says i saw this and thought of you it is the ride to the station at five in the morning without complaining it is remembering that someone hates a certain food and never ordering it again over the years these tiny acts build something so strong that you can go months without talking and still pick up the conversation in the same second where you left it with no awkward pause and no need to explain the silence at all most of life is just showing up again and again for the same small group of people until the years pile up into something you would not trade for anything in the world",
  "the internet taught us to measure a day by what we finished but some of the best days leave almost nothing behind except a feeling you went somewhere you slept well you laughed at something stupid you ate slowly and talked until it got dark none of that shows up in a list and none of it will impress anyone at a party but weeks later you will remember those days first and the busy ones will blur together into one grey strip that you cannot tell apart no matter how hard you try to sort it out honestly so i try to leave a few hours every week with nothing planned at all and let the day decide what it wants to be before the list gets a chance to speak",
];

const ID_SHORT: readonly string[] = [
  "hari ini terasa sangat nyaman untuk berjalan santai sambil menikmati angin dan suara kota yang pelan sekali seolah semua orang punya waktu luang hari itu",
  "aku suka menikmati sore sambil mendengarkan musik favorit di kursi dekat jendela tanpa pikiran yang berat sedikit pun dan hanya membiarkan waktu berjalan pelan",
  "terkadang hal sederhana bisa membuat hari lebih baik seperti teh hangat dan percakapan singkat dengan teman lama yang tiba tiba mengirim pesan tanpa alasan",
  "cuaca hari ini sangat cerah dan aku ingin keluar rumah untuk mencari jajanan langganan yang rasanya selalu konsisten dari dulu sampai sekarang kalau bisa sambil duduk di trotoar dan membiarkan matahari menghangatkan punggung sebentar",
  "pagi yang tenang itu anehnya berharga banget karena bisa mengatur semua sisa hari kalau aku bangun tanpa terburu buru dan sempat duduk sebentar dengan kopi hangat rasanya semua masalah jadi lebih kecil dan lebih mudah diselesaikan satu per satu dengan kepala yang lebih dingin dari biasanya",
  "jalan kaki tanpa headphone itu bikin telinga jadi peka lagi dan suara burung di pepohonan jadi terdengar sangat jelas walau masih di tengah kota yang ramai",
  "aku selalu ingat pepohonan di jalan menuju kantor karena daunnya berganti tiap musim tanpa pernah diminta siapa pun dan itu mengingatkan aku bahwa waktu terus berjalan",
  "masak sendiri di rumah itu cara paling murah buat bikin hati tenang setelah hari yang panjang tinggal potong potong bumbu masak sebentar dan tiba tiba malam terasa milik sendiri lagi tidak perlu resep yang rumit cukup yang hangat dan mudah dimakan pelan pelan sambil duduk santai",
  "aku menulis satu baris setiap malam tentang hal terbaik hari itu dan setelah sebulan jadi menyenangkan untuk dibaca ulang dan mengingat betapa banyak hal baik yang terjadi",
  "kota terdengar berbeda di pagi hari sebelum ramai dan aku suka membuka jendela hanya untuk mendengar keheningannya ketika semuanya masih bangun tidur kadang ada suara satu sepeda lewat atau langkah kaki orang yang berangkat kerja lebih awal dan dua menit itu terasa seperti hadiah kecil sebelum semuanya jadi ramai dan penuh suara lagi",
  "jalan tanpa arah itu kegiatan favoritku sejak dulu karena bisa masuk gang mana saja tanpa rencana kadang ketemu kucing tidur di motor kadang bau masakan dari dapur orang lain dan tiba tiba jadi lapar padahal baru makan siang tadi ceritanya bisa jadi panjang dan pulangnya selalu membawa satu hal kecil yang lucu",
  "kalau hujan aku tinggal di dalam rumah membuat teh dan menonton air di kaca jendela bergerak turun perlahan sekali dan sore jadi terasa lembut tanpa harus ke mana mana",
  "tidur siang sebentar itu obat paling ampuh dan dua puluh menit di sofa dengan tirai setengah tutup itu istirahat sungguhan dan sisa hari terasa seperti baru lagi",
  "setiap orang sebaiknya punya satu hal yang membuat tangan sibuk seperti menggambar atau memperbaiki barang kecil atau bermain alat musik karena kalau tangan sudah sibuk kepala akhirnya bisa berhenti sejenak dan pikiran yang berputar putar ikut berhenti lama kelamaan kemampuannya juga naik dan perasaan itu enak banget",
  "percakapan terbaik itu terjadi larut malam ketika tidak ada yang buru buru dan semua orang bisa jujur tanpa melihat jam terus dan hanya membiarkan cerita mengalir",
  "tanaman di meja kerja membuat kamar terasa hidup dan melihat daun baru terbuka itu tontonan paling lambat dan paling memuaskan di dunia dan cuma butuh sedikit air tiap minggu",
  "aku suka beli buah di pasar kecil dekat rumah karena penjualnya tahu buah mana yang bagus minggu itu dan selalu dapat satu ekstra tanpa bikin ribut soal itu sama sekali",
  "istirahat itu bukan hadiah setelah semua selesai karena selalu ada satu hal lagi yang harus dikerjakan kalau menunggu daftarnya habis maka tidak akan pernah selesai jadi istirahatnya direncanakan dulu dan pekerjaannya menyusul itu kedengarannya aneh tapi satu satunya cara supaya tetap sehat dan tetap bisa menyelesaikan pekerjaan",
  "hari minggu pagi itu untuk sarapan pelan dan lagu lama dan tidak ada yang boleh menanya soal kerjaan sebelum siang dan kopi dibiarkan saja dingin sendiri",
  "aku mulai tidur di jam yang sama tiap malam dan setelah dua minggu pagi tidak lagi terasa seperti perang sama alarm dan akhirnya bangun sebelum alarm berbunyi",
  "di jalan pulang ada satu pohon yang berubah tiap musim dan hari hari aku jadi mengukur waktu darinya kalau daunnya lebat hari panjang kalau rantingnya kosong pagi jadi dingin dan kabur dan entah kenapa tahu itu membuat setahun terasa lebih ringan untuk dijalaninya",
  "menulis pesan lalu menunggu balasan itu sedikit menegangkan yang tidak pernah membosankan walau usia bertambah terus dan senyumnya selalu datang duluan sebelum balasannya",
  "sudut favoritku di rumah itu kursi dekat jendela tempat matahari mendarat di sore hari dan semuanya jadi dua kali hangat walau radiatornya mati di tengah musim dingin",
  "kadang aku ambil jalan pulang yang lebih panjang cuma biar harinya tidak berakhir terlalu cepat dan sepuluh menit itu terasa seperti hadiah kecil yang aku berikan sendiri tanpa alasan apa pun",
  "meja yang rapi itu anehnya mengubah cara otak bekerja duduk di situ dan pekerjaan jadi terasa mungkin bukan berat kita tahu harus mulai dari mana dan sepuluh menit pertama bukan lagi bagian paling susah dari hari itu aku memang tidak rapi secara umum tapi permukaan ini dibersihkan tiap malam sebelum laptop ditutup",
  "bau roti segar dari toko di pojok itu cara tercepat bikin belanja biasa jadi terasa seperti petualangan kecil dan tidak pernah pulang tanpa beli satu apalagi kalau masih hangat dari oven",
  "aku terus bilang nanti belajar gambar dengan serius dan suatu hari pasti tapi untuk sekarang coretan sederhana di pinggir kertas sudah cukup untuk membuat rapat terasa lebih pendek",
  "tidur yang baik itu fondasi semuanya dan kalau rusak satu minggu ikut berantakan jadi aku jaga seperti janji penting tidak balas pesan ramai setelah sepuluh malam tidak minum kopi sore sore dan kamar dibuat gelap dan sejuk dan setelah beberapa minggu semuanya kembali rapi dengan sendirinya",
  "bis di malam hari itu punya suasana beda semua orang diam jendela hitam dan kota lewat seperti film tanpa suara sama sekali dan aku selalu berharap haltekunya datang lebih lambat",
  "aku suka kalau orang asing tersenyum atas candaanku lalu kami berdua pura pura tidak terjadi apa apa dan lanjut bicara seperti biasa tanpa ada yang mengubah nada bicara sedikit pun",
];

const ID_LONG: readonly string[] = [
  "belajar kota lewat jalan kaki itu kenikmatan yang pelan setelah beberapa minggu kamu tahu sudut mana yang dapat cahaya terbaik di pagi hari toko mana yang buka paling awal dan gang mana yang bau roti jam tujuh kamu mulai belok tanpa berpikir dan rute itu masuk ke tubuh bukan lagi ke kepala orang yang selalu naik kendaraan melewatkan peta kecil yang tumbuh di dalam diri ini dan penemuan pelan tentang tempat yang tidak pernah berhenti berubah bahkan ketika kamu merasa sudah hafal semuanya kota terbaik adalah yang selalu punya satu hal lagi untuk ditemukan setiap kali kamu lewat dan tidak ada satupun yang muncul di peta manapun",
  "rutinitas pagi itu membosankan untuk dibicarakan tapi diam diam menentukan bagaimana sisa hari terasa kalau jam pertama tenang seluruh hari ikut tenang dan kalau jam pertama berantakan kamu sepuluh kali berikutnya mencari lantai lagi aku tidak ketat ketat saja hanya melakukan beberapa hal yang sama dengan urutan yang sama lalu membiarkan tubuh bangun dengan kecepatannya sendiri sedikit kopi sedikit cahaya sedikit keheningan tanpa layar dulu sejenak dan hari punya peluang jauh lebih baik untuk berjalan baik bahkan sebelum ada yang benar benar dimulai kebiasaan kecil itulah intinya bukan daftar tugasnya",
  "persahabatan itu dibangun dari momen kecil yang berulang bukan dari janji besar yang dramatis itu pesan yang bilang aku lihat ini jadi inget kamu itu antar ke stasiun jam lima pagi tanpa mengeluh itu ingat seseorang tidak suka makanan tertentu dan tidak pernah memesannya lagi bertahun tahun hal hal kecil itu membangun sesuatu yang sangat kuat sampai kamu bisa berbulan bulan tidak bicara dan tetap lanjut percakapan dari detik terakhir yang sama tanpa jeda canggung dan tanpa perlu menjelaskan keheningan sama sekali sebagian hidup memang cuma soal datang lagi dan lagi untuk kelompok kecil yang sama sampai bertahun tahun menumpuk jadi sesuatu yang tidak akan kamu tukar dengan apa pun di dunia ini",
  "internet mengajarkan kita mengukur hari dari apa yang selesai tapi sebagian hari terbaik hampir tidak meninggalkan apa pun selain perasaan kamu pergi ke suatu tempat kamu tidur nyenyak kamu tertawa atas hal bodoh kamu makan pelan dan bicara sampai gelap tidak ada satupun yang masuk daftar dan tidak ada yang bikin kagum di pesta tapi berminggu minggu kemudian hari hari itulah yang kamu ingat duluan dan hari hari sibuk akan menyatu jadi satu strip abu abu yang tidak bisa dibedakan walau kamu mencoba mengurutkannya dengan susah payah jadi aku coba menyisakan beberapa jam tiap minggu tanpa rencana sama sekali dan membiarkan hari itu memilih mau jadi apa sebelum daftar tugas sempat bicara",
];

export interface PassagePools {
  short: readonly string[];
  long: readonly string[];
}

/** Exposed for tests. */
export const PASSAGE_POOLS: Record<TestLanguage, PassagePools> = {
  en: { short: EN_SHORT, long: EN_LONG },
  id: { short: ID_SHORT, long: ID_LONG },
};

const SHORT_60_MIN_LENGTH = 300;

/**
 * Picks a random passage for the given mode and language.
 * - 120s uses long passages so the clock has enough text to fill.
 * - 60s prefers the longer shorts for the same reason.
 * - 15s and 30s use the full short pool.
 * The previous passage is avoided when the pool allows it.
 */
export function pickPassage(
  mode: TestMode,
  language: TestLanguage,
  previous?: string,
): string {
  const pools = PASSAGE_POOLS[language];
  let pool: readonly string[];

  if (mode === 120) {
    pool = pools.long;
  } else if (mode === 60) {
    const medium = pools.short.filter(
      (passage) => passage.length >= SHORT_60_MIN_LENGTH,
    );
    pool = medium.length > 0 ? medium : pools.short;
  } else {
    pool = pools.short;
  }

  const candidates = previous
    ? pool.filter((passage) => passage !== previous)
    : pool;
  const source = candidates.length > 0 ? candidates : pool;

  return source[Math.floor(Math.random() * source.length)];
}
