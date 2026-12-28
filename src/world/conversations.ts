/** Original optional conversations. Pure authored graph: no save mutation, scoring or services. */
import {nearbyTarget, normalizeResponse, PHASES, type DialogueContent, type DialogueId, type Mood, type NPC, type WorldSave} from './quest'
export type ChatId = 'tama-topic'|'tama-time'|'tama-time-done'|'tama-direction'|'tama-direction-done'|
 'mame-topic'|'mame-vocab'|'mame-vocab-done'|'mame-habit'|'mame-habit-done'|
 'rain-seat'|'rain-check'|'rain-pack'|'rain-habit'|'rain-recap'|
 'sensei-listen'|'sensei-plan'|'sensei-chat-done'
type ChatNode = DialogueContent & {id:ChatId;npc:NPC;mood:Mood;board?:string;branches?:Partial<Record<string,ChatId>>;retry?:string;accepted?:readonly string[];typedNext?:ChatId}
const habits=[
 '毎晩、文法を復習することにしています','毎晩、文法を復習することにしている',
 'まいばん、ぶんぽうをふくしゅうすることにしています','まいばん、ぶんぽうをふくしゅうすることにしている',
].map(normalizeResponse)
const plans=[...['明後日','あさって'].flatMap(day=>['午後二時','午後2時','ごごにじ'].flatMap(time=>['体育館に集まる','体育館で集まる','たいいくかんにあつまる','たいいくかんであつまる'].map(place=>`${day}は${time}に${place}ことになっています`))),
 '午後二時に体育館に集まることになっています','午後二時に体育館で集まることになっています',
 '午後2時に体育館に集まることになっています','午後2時に体育館で集まることになっています',
 'ごごにじにたいいくかんにあつまることになっています','ごごにじにたいいくかんであつまることになっています',
].map(normalizeResponse)
export const CHATS:Record<ChatId,ChatNode>={
 'rain-seat':{
  id:'rain-seat',speaker:'Mochi-sensei',npc:'sensei',mood:'happy',board:'Class B · 放課後　After school',
  jp:'席に着いてください。明日は遠足です。マメさんは、傘を持っていくかどうか迷っています。',reading:'せきに ついてください。あしたは えんそくです。まめさんは、かさを もっていくか どうか まよっています。',
  en:'Please take your seat. Tomorrow is our school trip. Mame is wondering whether to bring an umbrella.',idn:'Silakan duduk. Besok kita akan berdarmawisata. Mame masih ragu apakah perlu membawa payung.',hint:'遠足（えんそく） means a school outing. Help Mame pack, then share a habit.',
  choices:[{id:'seat',jp:'はい、お願いします！'}],branches:{seat:'rain-check'},
 },
 'rain-check':{
  id:'rain-check',speaker:'Mochi-sensei',npc:'sensei',mood:'calm',board:'01 / 03 · N4　明日の天気',
  jp:'明日、雨が降るかどうか知りたいですね。何を調べますか。',reading:'あした、あめが ふるか どうか しりたいですね。なにを しらべますか。',
  en:'We want to know whether it will rain tomorrow. What should we check?',idn:'Kita ingin tahu apakah besok akan turun hujan. Apa yang perlu kita cek?',hint:'調べる（しらべる） means to look something up. 天気（てんき） means weather.',
  choices:[{id:'schedule',jp:'時間割を調べます。'},{id:'forecast',jp:'天気予報を調べます。'}],branches:{forecast:'rain-pack'},retry:'時間割 is the class timetable. Good for finding your next class! Look for the word for a weather forecast.',
 },
 'rain-pack':{
  id:'rain-pack',speaker:'Mochi-sensei',npc:'sensei',mood:'pleased',board:'02 / 03 · N4　午前 晴れ → 午後 雨',
  jp:'そう、天気予報ですね。明日は午前中は晴れですが、午後は雨です。マメさんに何と言いますか。',reading:'そう、てんきよほうですね。あしたは ごぜんちゅうは はれですが、ごごは あめです。まめさんに なんと いいますか。',
  en:'Yes, the weather forecast! Tomorrow morning will be sunny, but it will rain in the afternoon. What will you tell Mame?',idn:'Betul, prakiraan cuaca! Besok pagi cerah, tetapi siangnya akan turun hujan. Apa yang akan kamu katakan kepada Mame?',hint:'午前中 means in the morning. 午後 means after noon. Check both before packing.',
  choices:[{id:'umbrella',jp:'午後は雨だから、傘を持っていこう。'},{id:'sun',jp:'一日中晴れだから、傘はいらないよ。'}],branches:{umbrella:'rain-habit'},retry:'You spotted the sunshine. 一日中 means all day. Check what changes after lunch.',
 },
 'rain-habit':{
  id:'rain-habit',speaker:'Mochi-sensei',npc:'sensei',mood:'happy',board:'03 / 03 · N3　自分で決めた習慣',
  jp:'マメさんも傘をかばんに入れましたよ。では、毎朝、天気予報を見るのが自分で決めた習慣なら、どう言いますか。',reading:'まめさんも かさを かばんに いれましたよ。では、まいあさ、てんきよほうを みるのが じぶんで きめた しゅうかんなら、どう いいますか。',
  en:'Mame packed an umbrella too! How would you say you make a habit of checking the forecast each morning?',idn:'Mame juga sudah memasukkan payung ke tas! Bagaimana kamu mengatakan bahwa kamu membiasakan diri melihat prakiraan cuaca setiap pagi?',hint:'Use the dictionary form 見る + ことにしています for a routine you chose.',
  choices:[{id:'wish',jp:'毎朝、天気予報を見たいです。'},{id:'rule',jp:'毎朝、天気予報を見ることになっています。'},{id:'habit',jp:'毎朝、天気予報を見ることにしています。'}],
  branches:{habit:'rain-recap'},retry:'見たい expresses a wish. ことになっています suggests an established arrangement. Try the ending for a routine you chose yourself.',
 },
 'rain-recap':{
  id:'rain-recap',speaker:'Mochi-sensei',npc:'sensei',mood:'proud',board:'おさらい · ～ことにしています',
  jp:'よくできました！「毎朝、天気予報を見ることにしています」。自分で決めた習慣を伝えられましたね。今日はここまでです。',reading:'よく できました！「まいあさ、てんきよほうを みることに しています」。じぶんで きめた しゅうかんを つたえられましたね。きょうは ここまでです。',
  en:'Well done! “I make a habit of checking the forecast every morning.” You explained your own routine. That’s all for today.',idn:'Bagus! “Saya membiasakan diri melihat prakiraan cuaca setiap pagi.” Kamu berhasil menjelaskan kebiasaan pilihanmu sendiri. Sekian untuk hari ini.',hint:'N4 天気予報（てんきよほう） weather forecast → N3 verb + ことにしています personal routine. Try replacing the verb phrase with 本を読む, to read a book.',
 },
 'tama-topic':{
  id:'tama-topic',speaker:'Tama',npc:'tama',mood:'pleased',
  jp:'学校のことで、何か聞きたいことはありますか。授業の時間でも、道順でも、何でも聞いてくださいね。',reading:'がっこうの ことで、なにか ききたい ことは ありますか。じゅぎょうの じかんでも、みちじゅんでも、なんでも きいてくださいね。',
  en:'Is there anything you would like to ask about school? Feel free to ask about the class time or directions.',idn:'Ada yang ingin kamu tanyakan tentang sekolah? Silakan tanya tentang waktu pelajaran atau arah jalan.',hint:'Choose a topic. Both are welcome; this is a conversation, not a test.',
  choices:[{id:'time',jp:'授業は何時からですか。'},{id:'direction',jp:'学校へはどう行けばいいですか。'}],branches:{time:'tama-time',direction:'tama-direction'},
 },
 'tama-time':{
  id:'tama-time',speaker:'Tama',npc:'tama',mood:'calm',
  jp:'授業は九時からです。駅から学校までは歩いて十分ぐらいです。八時半に駅を出ると、何時ごろ学校に着きますか。',reading:'じゅぎょうは くじからです。えきから がっこうまでは あるいて じゅっぷんぐらいです。はちじはんに えきを でると、なんじごろ がっこうに つきますか。',
  en:'Class starts at nine. It is about a ten-minute walk from the station to school. If you leave the station at eight thirty, about what time do you arrive?',idn:'Pelajaran dimulai pukul sembilan. Dari stasiun ke sekolah sekitar sepuluh menit berjalan kaki. Jika berangkat pukul setengah sembilan, kira-kira pukul berapa kamu sampai?',hint:'N4 time review: 八時半 = 8:30; 十分 = ten minutes; ごろ means approximately.',
  choices:[{id:'840',jp:'八時四十分ごろです。'},{id:'900',jp:'九時ごろです。'},{id:'820',jp:'八時二十分ごろです。'}],branches:{'840':'tama-time-done'},retry:'Take another look at the departure time and the walking time. About ten minutes after eight thirty is the idea.',
 },
 'tama-time-done':{
  id:'tama-time-done',speaker:'Tama',npc:'tama',mood:'pleased',
  jp:'その通りです。八時四十分ごろですね。時間に余裕がありますよ。気をつけて行ってらっしゃい！',reading:'そのとおりです。はちじよんじゅっぷんごろですね。じかんに よゆうが ありますよ。きをつけて いってらっしゃい！',
  en:'Exactly, about eight forty. You have time to spare. Take care on your way!',idn:'Betul, sekitar pukul delapan lewat empat puluh. Kamu masih punya waktu. Hati-hati di jalan!',hint:'ごろ is an approximate clock time; ぐらい can express an approximate duration. Optional chat complete.',
 },
 'tama-direction':{
  id:'tama-direction',speaker:'Tama',npc:'tama',mood:'calm',
  jp:'学校へ行くなら、この道をまっすぐ進んでください。途中に小さな庭があります。その先が学校です。道順は分かりましたか。',reading:'がっこうへ いくなら、このみちを まっすぐ すすんでください。とちゅうに ちいさな にわが あります。そのさきが がっこうです。みちじゅんは わかりましたか。',
  en:'To get to school, go straight along this road. There is a small garden along the way. The school is beyond it. Do you understand the directions?',idn:'Untuk ke sekolah, berjalan lurus di jalan ini. Ada taman kecil di tengah perjalanan. Sekolah berada setelahnya. Apakah kamu paham arah jalannya?',hint:'Directions practice: まっすぐ進む = go straight; その先 = beyond that.',
  choices:[{id:'straight',jp:'この道をまっすぐ行くんですね。'},{id:'back',jp:'駅に戻るんですね。'},{id:'turn',jp:'ここで左に曲がるんですね。'}],branches:{straight:'tama-direction-done'},retry:'Tama said まっすぐ, so confirm that you will continue straight along this road.',
 },
 'tama-direction-done':{
  id:'tama-direction-done',speaker:'Tama',npc:'tama',mood:'pleased',
  jp:'はい、そうです！確認できてよかったです。分からなくなったら、また聞きに来てくださいね。',reading:'はい、そうです！かくにんできて よかったです。わからなく なったら、また ききに きてくださいね。',
  en:'Yes, that is right! I am glad we confirmed it. If you get lost, come ask me again.',idn:'Ya, benar! Syukurlah sudah dipastikan. Kalau bingung, datanglah untuk bertanya lagi.',hint:'Repeating directions back is a useful way to confirm what someone told you. Optional chat complete.',
 },
 'mame-topic':{
  id:'mame-topic',speaker:'Mame',npc:'mame',mood:'happy',
  jp:'ねえ、授業の後、一緒に日本語を勉強しない？ 単語と文法、どっちを練習したい？',reading:'ねえ、じゅぎょうの あと、いっしょに にほんごを べんきょうしない？ たんごと ぶんぽう、どっちを れんしゅうしたい？',
  en:'Hey, want to study Japanese together after class? Which do you want to practice, vocabulary or grammar?',idn:'Hei, mau belajar bahasa Jepang bersama setelah pelajaran? Mau latihan kosakata atau tata bahasa?',hint:'Choose what you feel like practicing. There is no wrong preference.',
  choices:[{id:'vocab',jp:'単語を練習したいな。'},{id:'habit',jp:'文法を練習したいな。'}],branches:{vocab:'mame-vocab',habit:'mame-habit'},
 },
 'mame-vocab':{
  id:'mame-vocab',speaker:'Mame',npc:'mame',mood:'calm',
  jp:'いいね！新しい単語は例文と一緒に覚えたいな。「調べる」って、どんなふうに使うんだっけ？',reading:'いいね！あたらしい たんごは れいぶんと いっしょに おぼえたいな。「しらべる」って、どんな ふうに つかうんだっけ？',
  en:'Great! I want to remember new words together with example sentences. How do we use shiraberu, again?',idn:'Asyik! Aku ingin mengingat kosakata baru bersama contoh kalimatnya. Bagaimana cara menggunakan shiraberu, ya?',hint:'Vocabulary review: 調べる means to look up, check or investigate. Choose a natural example.',
  choices:[{id:'look-up',jp:'分からない言葉を辞書で調べる。'},{id:'close',jp:'本を閉じる。'},{id:'forget',jp:'単語を忘れる。'}],branches:{'look-up':'mame-vocab-done'},retry:'All three are ordinary Japanese sentences, but Mame asked for one using 調べる to look something up.',
 },
 'mame-vocab-done':{
  id:'mame-vocab-done',speaker:'Mame',npc:'mame',mood:'relieved',
  jp:'そうそう、それだ！分からない言葉があったら、辞書で調べてみようね。ありがとう！',reading:'そうそう、それだ！わからない ことばが あったら、じしょで しらべてみようね。ありがとう！',
  en:'Yes, that is it! When we find a word we do not know, let us try looking it up in a dictionary. Thanks!',idn:'Iya, itu dia! Kalau ada kata yang belum kita ketahui, ayo coba mencarinya di kamus. Terima kasih!',hint:'辞書で shows the means used to look something up. Optional chat complete.',
 },
 'mame-habit':{
  id:'mame-habit',speaker:'Mame',npc:'mame',mood:'calm',
  jp:'私は毎朝、単語を十個復習することにしているんだ。ハルは毎晩、文法を復習するのが習慣だと伝えたいとき、どう言う？',reading:'わたしは まいあさ、たんごを じゅっこ ふくしゅうすることに しているんだ。はるは まいばん、ぶんぽうを ふくしゅうするのが しゅうかんだと つたえたい とき、どう いう？',
  en:'I make it a habit to review ten vocabulary words every morning. Haru, how would you say it if you wanted to tell me that reviewing grammar every night is your habit?',idn:'Aku membiasakan diri mengulang sepuluh kosakata setiap pagi. Haru, bagaimana kamu mengatakan bahwa mengulang tata bahasa setiap malam adalah kebiasaanmu?',hint:'Hibiki N3 ～ことにしている expresses a personal rule or habit, different from a wish or an arrangement decided for you.',
  choices:[{id:'personal-rule',jp:'毎晩、文法を復習することにしています。'},{id:'wish',jp:'毎晩、文法を復習したいです。'},{id:'arranged',jp:'毎晩、文法を復習することになっています。'}],branches:{'personal-rule':'mame-habit-done'},typed:true,accepted:habits,typedNext:'mame-habit-done',retry:'Choose the phrasing that says you make a personal habit of reviewing grammar, not just that you want to or that it is arranged.',
 },
 'mame-habit-done':{
  id:'mame-habit-done',speaker:'Mame',npc:'mame',mood:'happy',
  jp:'いいね！自分で決めた習慣なんだね。毎日少しずつ、一緒に頑張ろう！',reading:'いいね！じぶんで きめた しゅうかんなんだね。まいにち すこしずつ、いっしょに がんばろう！',
  en:'Nice! It is a habit you decided on yourself. Let us do our best together, a little every day!',idn:'Bagus! Itu kebiasaan yang kamu putuskan sendiri. Ayo berusaha bersama sedikit demi sedikit setiap hari!',hint:'～ことにしている is an ongoing personal rule. Optional chat complete; no study score or mission progress changed.',
 },
 'sensei-listen':{
  id:'sensei-listen',speaker:'Mochi-sensei',npc:'sensei',mood:'calm',listening:true,
  jp:'今日の連絡です。明後日は午後二時に体育館に集まることになっています。雨の場合も、場所は変わりません。何時に、どこに集まりますか。',reading:'きょうの れんらくです。あさっては ごご にじに たいいくかんに あつまることに なっています。あめの ばあいも、ばしょは かわりません。なんじに、どこに あつまりますか。',
  en:'Here is today’s announcement. The day after tomorrow, we are scheduled to gather in the gym at two in the afternoon. The location will not change even if it rains. What time and where do we gather?',idn:'Ini pengumuman hari ini. Lusa kita dijadwalkan berkumpul di gedung olahraga pukul dua siang. Tempatnya tidak berubah meskipun hujan. Pukul berapa dan di mana kita berkumpul?',hint:'Time/place review: 明後日（あさって） = day after tomorrow, 午後二時 = 2 p.m., 体育館 = gymnasium. N3 ～ことになっている describes an arrangement.',
  choices:[{id:'gym-two',jp:'午後二時に体育館に集まります。'},{id:'gym-three',jp:'午後三時に体育館に集まります。'},{id:'library-two',jp:'午後二時に図書室に集まります。'}],branches:{'gym-two':'sensei-plan'},retry:'Try listening again for the time and the place. You can reveal the transcript or use a slower device voice at any time.',
 },
 'sensei-plan':{
  id:'sensei-plan',speaker:'Mochi-sensei',npc:'sensei',mood:'pleased',
  jp:'その通りです。では、連絡を聞いていなかった生徒に明後日の予定を伝えましょう。決まっている予定だと分かる言い方はどれですか。',reading:'そのとおりです。では、れんらくを きいていなかった せいとに あさっての よていを つたえましょう。きまっている よていだと わかる いいかたは どれですか。',
  en:'Exactly. Now tell a student who had not heard the announcement about the plan for the day after tomorrow. Which wording communicates that it is an arrangement?',idn:'Tepat. Sekarang sampaikan rencana lusa kepada siswa yang belum mendengar pengumuman. Ungkapan mana yang menunjukkan bahwa rencana tersebut sudah ditetapkan?',hint:'Use ～ことになっています for an established arrangement. Keep the day, time and place from the announcement.',
  choices:[{id:'plan',jp:'明後日は午後二時に体育館に集まることになっています。'},{id:'wish',jp:'明後日は午後二時に体育館に集まりたいです。'},{id:'wrong-time',jp:'明後日は午後三時に体育館に集まることになっています。'}],branches:{plan:'sensei-chat-done'},typed:true,accepted:plans,typedNext:'sensei-chat-done',retry:'Choose the wording that relays the decided schedule rather than a personal wish; keep the time and place from the announcement.',
 },
 'sensei-chat-done':{
  id:'sensei-chat-done',speaker:'Mochi-sensei',npc:'sensei',mood:'proud',
  jp:'すばらしい！連絡を理解して、決まっている予定を伝えられましたね。これからも、耳で聞いた日本語を自分の言葉で伝える練習をしましょう。',reading:'すばらしい！れんらくを りかいして、きまっている よていを つたえられましたね。これからも、みみで きいた にほんごを じぶんの ことばで つたえる れんしゅうを しましょう。',
  en:'Wonderful! You understood the announcement and conveyed the arrangement. Let us keep practicing passing along Japanese that you hear in your own words.',idn:'Luar biasa! Kamu memahami pengumuman dan berhasil menyampaikan rencana yang telah ditetapkan. Mari terus berlatih menyampaikan bahasa Jepang yang kamu dengar dengan kata-katamu sendiri.',hint:'Listening practice complete. You may replay this optional chat any time; your main study and mission records are unchanged.',
 },
}
export function isChatId(id:string):id is ChatId{return Object.prototype.hasOwnProperty.call(CHATS,id)}
export const CHAT_LABEL:Record<NPC,string>={tama:'Station chat · Time & directions',mame:'Study together · Vocabulary & habits',sensei:'Listening mini-lesson · School announcement'}
export function chatUnlocked(s:WorldSave,npc:NPC):boolean {
 const phase=PHASES.indexOf(s.phase)
 return npc==='tama'?phase>=1:npc==='mame'?phase>=2:s.phase==='complete'
}
function atChatNpc(s:WorldSave,npc:NPC):boolean{return chatUnlocked(s,npc)&&nearbyTarget(s.zone,s.position)?.id===npc}
/** Only successful/revisit core dialogue cards offer optional chats. */
export function chatStart(s:WorldSave,core:DialogueId):ChatId|undefined {
 if(core==='tama-after'&&atChatNpc(s,'tama'))return 'tama-topic'
 if((core==='mame-clue'||core==='mame-after')&&atChatNpc(s,'mame'))return 'mame-topic'
 if(core==='sensei-done'&&atChatNpc(s,'sensei'))return 'sensei-listen'
}
export function lessonAvailable(s:WorldSave,id:DialogueId|ChatId):boolean {
 return (id==='sensei-done'||id==='rain-recap')&&atChatNpc(s,'sensei')
}
export type ChatResult={dialogue:ChatId;feedback?:string}
/** Returns only a next scripted node/message; never a WorldSave or review/score. */
export function chatAnswer(s:WorldSave,id:ChatId,value:string,typed=false,listeningReady=false):ChatResult|undefined {
 const d=CHATS[id]
 if(!atChatNpc(s,d.npc)||!d.choices||(d.listening&&!listeningReady))return undefined
 if(typed){
  if(d.typedNext&&d.accepted?.includes(normalizeResponse(value)))return {dialogue:d.typedNext}
  return {dialogue:id,feedback:'This reply is not in our reviewed example set, so it cannot be evaluated here. Compare a supported example; your Japanese may still be valid.'}
 }
 const next=d.branches?.[value]
 return next?{dialogue:next}:{dialogue:id,feedback:d.retry??'Choose either topic to continue the conversation.'}
}
/** Kana reading preserves authored readings of ambiguous kanji. Never takes free-form input. */
export function speechText(d:DialogueContent):string{return d.reading.replace(/\s+/g,'')}
