"""Trains the tiny model behind the "tell it what to change" box.

It only sorts a short request (English, Roman Urdu or Urdu) into one kind of
change. It is a linear classifier over hashed letter groups, so it copes with
spelling differences and is small enough to load on any phone.
Run: python3 model/train.py   (writes ../helper-model.js)
"""
import base64, json, os, random
import numpy as np

random.seed(7); rng = np.random.default_rng(7)
SIZE = 4096
C = "red green blue yellow orange pink purple black white brown gold maroon laal lal hara sabz neela peela narangi gulabi jamni kala safed bhoora sunehri سرخ لال سبز ہرا نیلا پیلا نارنجی گلابی جامنی کالا سفید بھورا سنہری".split()
S = "photos;pictures;gallery;menu;products;map;location;story;about;how to order;opening hours;timing;hours;share button;tasveerein;tasveer;naqsha;kahani;menu wala hissa;auqat;تصویریں;تصاویر;مینو;نقشہ;کہانی;اوقات;گیلری;چیزیں;moving line;order steps".split(";")
I = "itemx;itemx;itemx;chicken biryani;beef karahi;naan;seekh kebab;pizza;burger;kurta;shampoo;screen repair;haircut;doodh;chawal;بریانی;نان;کباب;چائے;کڑاہی;دودھ;jora;chai;lassi;fries".split(";")
T = "fresh food every day;hungry come in;best taste in town;garam garam khana;aaj ka khaas;asli desi zaiqa;تازہ کھانا;آئیں اور کھائیں;janan foods;ali store;welcome to our shop;real taste;bismillah;karachi house;ali sweets;bismillah foods;rehman store;lahori chaska;janan;مزے دار کھانا".split(";")
P = "burns road karachi;gulshan;lahore;bradford;model town;main bazaar;صدر;لاہور;green street london;east ham".split(";")
L = "english;urdu;roman urdu;roman;انگریزی;اردو;رومن;angrezi;انگلش;english;urdu".split(";")
W = "fresh;premium;bold;warm;classy;fancy;luxury;modern;simple;shandar;taza;shokh;riwayati;شاندار;تازہ;شوخ;روایتی".split(";")

D = {
'dark': "ڈارک کریں;ڈارک موڈ;رنگ ڈارک کریں;make it dark;make it darker;dark mode;dark background;black background;darker please;i want a dark theme;too bright make it darker;change to dark;turn it dark;night mode;dark colours;isko dark karo;dark kar do;dark kr do;thora dark karo;gehra kar do;rang gehra karo;kala background;background kala kar do;background black karo;andhera karo;zyada dark;اندھیرا کر دو;گہرا کر دیں;ڈارک کر دو;کالا بیک گراؤنڈ;پس منظر کالا کر دیں;گہرا رنگ کر دیں;the background should be black;make the background darker",
'light': "roshni karo;roshni zyada karo;background roshan kar do;background halka karo;make the background lighter;make it light;make it lighter;light mode;white background;brighter please;make it brighter;too dark;it is too dark;light theme;change to light;make the background white;halka kar do;light kar do;roshan karo;bright karo;background safed karo;background white kar do;safed background;bohat dark hai;zyada dark hai kam karo;ہلکا کر دیں;روشن کر دیں;لائٹ کر دو;سفید بیک گراؤنڈ;پس منظر سفید کر دیں;بہت گہرا ہے;lighter colours;day mode",
'color': "make the background {c};{c} background;background {c} kar do;everything {c};sab {c} kar do;پس منظر {c} کر دیں;make it {c};change the colour to {c};change color to {c};{c} colour;{c} color please;use {c};i want {c};make the buttons {c};main colour {c};i want it in {c};turn it {c};{c} buttons;change the colour;change colors;different colour;another colour;colour {c} kar do;rang {c} kar do;rang {c} karo;{c} rang;{c} rang laga do;button {c} kar do;isko {c} karo;{c} kar do;rang badlo;rang badal do;color change karo;color change kr do;dusra rang;رنگ {c} کر دیں;رنگ {c} کر دو;{c} رنگ;{c} کر دیں;بٹن {c} کر دیں;رنگ بدل دیں;رنگ بدلو;دوسرا رنگ;the colour should be {c};more {c}",
'style': "make it {w};{w} style;change the style;change the style to {w};another style;different style;different design;change the design;change design;new design;another template;different template;i dont like this design;try another look;make it look {w};use the {w} style;{w} design;design badlo;design change karo;design badal do;style badlo;style {w} kar do;{w} wala design;dusra design;dusra template;koi aur design;ڈیزائن بدل دیں;ڈیزائن بدلو;دوسرا ڈیزائن;{w} انداز;{w} ڈیزائن;سٹائل بدل دیں;انداز بدلیں;change the layout;another layout",
'better': "make it modern and beautiful;make it more modern;more professional please;look more professional;make it better;make it look better;improve it;optimize it;optimise the website;make it more professional;make it beautiful;make it nicer;make it look good;fix the design;it looks boring;it is boring;surprise me;upgrade it;make it amazing;isko behtar karo;behtar bana do;acha bana do;aur acha karo;khoobsurat bana do;professional bana do;acha nahi lag raha;boring hai;optimize kar do;بہتر کر دیں;اور اچھا بنا دیں;خوبصورت بنا دیں;اچھا نہیں لگ رہا;پروفیشنل بنا دیں;make it pop;i dont like it",
'textup': "bigger text;make the text bigger;increase font size;larger writing;text is too small;i cant read it;bigger font;bigger letters;make the words bigger;big headline;make the headline bigger;text bara karo;text bada kar do;likhai bari karo;likhai bari kar do;font bara kar do;alfaaz baray karo;text chota hai;لکھائی بڑی کر دیں;لکھائی بڑی کرو;ٹیکسٹ بڑا کر دیں;فونٹ بڑا کریں;الفاظ بڑے کر دیں;لکھائی چھوٹی ہے;enlarge the text;make the title bigger",
'textdown': "shrink the text;shrink the headline;the text is too large;the letters are huge;writing is too big;smaller text;make the text smaller;decrease font size;text is too big;smaller font;smaller letters;make the words smaller;make the headline smaller;headline is too big;text chota karo;text chota kar do;likhai choti karo;likhai choti kar do;font chota kar do;text bohat bara hai;لکھائی چھوٹی کر دیں;ٹیکسٹ چھوٹا کر دیں;فونٹ چھوٹا کریں;لکھائی بہت بڑی ہے;reduce the text size;make the title smaller",
'photoup': "bigger photos;make the photos bigger;bigger pictures;large images;make images larger;photos are too small;increase picture size;one photo in a row;tasveerein bari karo;photo bari kar do;tasveer bari kar do;pictures bari karo;photos bari karo;تصویریں بڑی کر دیں;تصویر بڑی کرو;فوٹو بڑی کر دیں;تصویریں چھوٹی ہیں;enlarge the pictures;show the photos bigger",
'photodown': "smaller photos;make the photos smaller;smaller pictures;small images;photos are too big;pictures are too big;decrease picture size;more photos in a row;three in a row;tasveerein choti karo;photo choti kar do;tasveer choti kar do;pictures choti karo;تصویریں چھوٹی کر دیں;تصویر چھوٹی کرو;فوٹو چھوٹی کر دیں;تصویریں بہت بڑی ہیں;shrink the images",
'round': "round corners;make it round;rounded corners;make the corners round;softer corners;round buttons;curved edges;gol karo;gol kar do;kinare gol karo;button gol kar do;گول کر دیں;کونے گول کر دیں;کنارے گول کرو;make the photos round;soft edges",
'square': "i dont want round corners;dont make it round;corners should not be round;no curves;gol mat karo;gol nahi chahiye;گول نہیں چاہیے;square corners;make it square;sharp corners;no round corners;straight edges;sharp edges;square buttons;remove the round corners;chokor karo;chakor kar do;kinare seedhe karo;چوکور کر دیں;کونے سیدھے کر دیں;چوکور کرو;make the photos square;boxy corners",
'up': "move the {s} up;move {s} up;put the {s} at the top;{s} first;{s} on top;show the {s} first;bring {s} up;{s} higher;move the {s} above the menu;put {s} before the menu;{s} upar karo;{s} upar kar do;{s} ko upar le aao;{s} sab se upar;{s} pehle dikhao;{s} اوپر کر دیں;{s} کو اوپر لے آئیں;{s} سب سے اوپر;{s} پہلے دکھائیں;{s} اوپر کرو;i want the {s} at the top",
'down': "move the {s} down;move {s} down;put the {s} at the bottom;{s} last;{s} at the end;{s} lower;move the {s} below the menu;put {s} after the menu;{s} neeche karo;{s} neeche kar do;{s} niche kr do;{s} ko neeche le jao;{s} sab se neeche;{s} aakhir mein;{s} نیچے کر دیں;{s} کو نیچے لے جائیں;{s} سب سے نیچے;{s} آخر میں;{s} نیچے کرو",
'hide': "remove the {s};delete the {s};hide the {s};take out the {s};no {s};i dont want the {s};get rid of the {s};without {s};{s} hata do;{s} hatao;{s} nikal do;{s} nahi chahiye;{s} delete karo;{s} khatam karo;{s} ہٹا دیں;{s} ہٹاؤ;{s} نہیں چاہیے;{s} نکال دیں;{s} ختم کر دیں;remove {i};delete {i};take off {i} from the menu;{i} hata do;{i} nikal do;{i} delete kar do;we dont sell {i};{i} ab nahi milta;{i} ہٹا دیں;{i} نکال دیں;{i} نہیں ملتا",
'show': "show the {s};show the {s} again;bring back the {s};add the {s} back;put the {s} back;i want the {s};where is the {s};{s} dikhao;{s} wapas lao;{s} wapas laga do;{s} دکھائیں;{s} واپس لائیں;{s} واپس لگا دیں;unhide the {s};turn on the {s}",
'headline': "change the headline to {t};headline {t};headline: {t};change the title to {t};change the big line to {t};the top line should say {t};write {t} at the top;change the heading to {t};change the headline;change the big text;top text {t};put {t} as the headline;headline badlo;headline {t} kar do;bari line {t} kar do;upar likho {t};upar {t} likh do;upar wali line badlo;heading {t} rakho;بڑی لائن {t} کر دیں;اوپر لکھیں {t};سرخی {t} رکھیں;ہیڈلائن بدل دیں;بڑی لائن بدل دیں;اوپر والی لائن بدلو;make the headline say {t}",
'name': "naam {t} karo;dukaan ka naam {t} kar do;iska naam {t} rakh do;change the shop name to {t};change the name to {t};the name is {t};shop name {t};rename it to {t};rename the shop {t};call it {t};wrong name;change the name;naam {t} kar do;dukaan ka naam {t} hai;naam badlo;naam badal do;shop ka naam {t} rakho;نام {t} کر دیں;دکان کا نام {t} ہے;نام بدل دیں;نام {t} رکھیں;the restaurant is called {t}",
'price': "change the price of {i} to #;{i} is #;{i} price #;{i} costs #;make {i} #;set {i} to #;{i} should be #;price of {i} is wrong it is #;{i} for #;change {i} to #;{i} ki qeemat # kar do;{i} # ka hai;{i} # ka kar do;{i} ka rate # karo;{i} ka price # kar do;{i} کی قیمت # کر دیں;{i} # کا ہے;{i} # روپے کا کر دیں;{i} کا ریٹ # کرو;change the price;prices change karo;قیمت بدل دیں",
'add': "add {i} #;add {i} for #;add {i} to the menu;add a new product {i} #;also add {i} #;put {i} on the menu;we also sell {i};we also have {i} #;new item {i} #;include {i} #;{i} bhi add karo #;{i} add kar do;menu mein {i} # add karo;{i} shamil karo #;{i} bhi milta hai;{i} شامل کر دیں;{i} # شامل کریں;مینو میں {i} شامل کریں;{i} بھی ملتا ہے;ایک اور چیز {i} #;add another item",
'phone': "change the phone number to #;change the number to #;whatsapp number is #;our number is #;the number is #;number is wrong it is #;phone #;whatsapp #;new number #;change the whatsapp number;number # kar do;number badlo;hamara number # hai;whatsapp number # hai;نمبر # کر دیں;ہمارا نمبر # ہے;نمبر بدل دیں;واٹس ایپ نمبر # ہے",
'area': "change the address to {p};the address is {p};we are in {p};our shop is in {p};change the area to {p};location is {p};change the address;wrong address;address {p};we moved to {p};pata {p} kar do;address {p} kar do;dukaan {p} mein hai;hum {p} mein hain;pata badlo;پتہ {p} کر دیں;دکان {p} میں ہے;پتہ بدل دیں;ہم {p} میں ہیں;ایڈریس {p} ہے",
'hours': "we open at # and close at #;open from # to #;opening hours # to #;change the hours to # to #;change the timing to # to #;we are open # to #;closing time is #;we close at #;we open at #;timing # se # tak;dukaan # baje khulti hai;# baje band hoti hai;timing # se # kar do;# baje se # baje tak khula hai;اوقات # سے # تک;دکان # بجے کھلتی ہے;# بجے بند ہوتی ہے;# سے # تک کھلا ہے;change the opening hours;وقت بدل دیں;open 24 hours",
'story': "change the story to {t};the story should say {t};add a story {t};about us {t};write about us {t};change the about text;write {t} in the story;about the shop {t};kahani mein likho {t};kahani badlo;hamare baare mein likho {t};کہانی میں لکھیں {t};کہانی بدل دیں;ہمارے بارے میں لکھیں {t};add an about section {t}",
'lang': "change the language to {l};make it in {l};in {l} please;translate to {l};write it in {l};{l} language;{l} version;switch to {l};change the language;{l} mein karo;{l} mein kar do;zuban {l} kar do;zuban badlo;{l} main likho;{l} میں کر دیں;زبان {l} کر دیں;زبان بدل دیں;{l} میں لکھیں;ترجمہ {l} میں کریں;i want it in {l}",
'mainphoto': "change the main photo;change the top photo;change the first picture;use another photo at the top;use photo # at the top;put photo # first;make photo # the main photo;different main picture;main photo #;change the big picture;change the cover photo;upar wali tasveer badlo;pehli tasveer badal do;main photo badlo;photo # upar lagao;tasveer # sab se upar;اوپر والی تصویر بدل دیں;پہلی تصویر بدلیں;تصویر # اوپر لگائیں;بڑی تصویر بدل دیں;swap the hero image",
'undo': "undo;undo that;go back;put it back;no not that;that was wrong;i liked it before;take it back;reverse that;previous one;change it back;wapas karo;wapas kar do;pehle wala;pehle jaisa kar do;nahi yeh nahi;واپس کر دیں;پہلے جیسا کر دیں;واپس کرو;نہیں یہ نہیں;no no go back;the old one was better;cancel that",
'reset': "start again;start over;reset everything;remove all changes;undo everything;back to the start;reset;shuru se karo;sab kuch wapas karo;sab khatam karo;phir se shuru karo;شروع سے کریں;سب کچھ واپس کر دیں;سب تبدیلیاں ہٹا دیں;clear all my changes",
'none': "how do i publish it;how do i put this online;put it on the internet;internet pe kaise daalun;how do i use this;how do i sell it;what is my name;aap kya kar sakte ho;yeh kya hai;kya naam hai;kaise karun;add a video;add online payment;add credit card payment;make a login page;send it to my customer;publish the website;put it online;how much does it cost;what is your name;hello;hi;thank you;how are you;add a chatbot;add my instagram;connect facebook;make an app;who are you;what can you do;help;what time is it;tell me a joke;add a booking calendar;add customer reviews;add music;send an email;shukriya;kya haal hai;aap kaun ho;video lagao;online kaise karun;payment lagao;شکریہ;آپ کون ہیں;ویڈیو لگائیں;آن لائن کیسے کریں;سلام;google pe lao;make it number one on google;add delivery tracking;add a contact form;write a poem;buy a domain;asdf qwer;okay;yes;nice;good job;add a facebook link;insta ka link lagao",
}
KINDS = list(D)
# More ways people ask, collected while testing.
MORE = {
"dark": [
"can you give it a darker look",
"rang thora gehra kr dein bhai",
"اس کو تھوڑا ڈارک کریں",
"dark",
"put a black theme on it",
"sab kala kar do piche se",
"black theme",
"put a black theme",
"theme black karo",
"کالی تھیم",
"ڈارک تھیم لگا دیں"
],
"light": [
"its way too dark for me",
"thori roshni karo background mein",
"the whole thing is gloomy, brighten it",
"سفید تھیم لگا دیں",
"سفید تھیم",
"white theme",
"put a white theme",
"روشن تھیم لگا دیں"
],
"color": [
"i would like red buttons instead",
"sab kuch neela kar dein",
"رنگ ہرا کر دو",
"try green",
"make the background blue",
"orange",
"swap the green for maroon",
"buttons ka rang peela rakho",
"نیلے رنگ میں کر دیں",
"can we go with purple"
],
"style": [
"i want a completely different design",
"give me the luxury look",
"koi dusra design dikhao",
"show me something else",
"template change kar dein bhai",
"show me another one",
"something else",
"kuch aur dikhao",
"show me other designs",
"کوئی اور دکھائیں"
],
"better": [
"make it look more modern and professional",
"can you optimise it for me",
"yeh acha nahi hai isko behtar karo",
"it looks cheap",
"زیادہ خوبصورت کر دیں"
],
"textup": [
"the writing is tiny",
"likhai thori bari kr do",
"my dad cant read this, enlarge the writing",
"font thora bara",
"the writing is tiny",
"writing is so small",
"letters are tiny",
"cant read"
],
"textdown": [
"the big writing is too large, shrink it",
"letters thore chote karein",
"the letters are too big",
"writing too large"
],
"photoup": [
"can the food pictures be larger",
"tasweerein bari kar dein",
"images too small",
"i want huge pictures",
"huge pictures",
"i want big photos",
"giant images",
"big pictures please"
],
"photodown": [
"make pictures small",
"pictures choti kr dein"
],
"round": [
"give the pictures rounder corners",
"corners ko gol kar dein"
],
"square": [
"i dont want curved corners",
"sharp edges please"
],
"up": [
"move the photos up",
"photos sab se pehle dikhao",
"put the map above the menu",
"تصویریں اوپر لے جاؤ",
"show pictures before the menu",
"mapp should be at the top",
"{s} should be at the top",
"{s} should be first"
],
"down": [
"send the menu to the bottom",
"gallery ko neeche kr do",
"kahani ko aakhir mein rakho",
"move photos below the map"
],
"hide": [
"take away the map",
"naqsha hata dein please",
"we don't do itemx anymore",
"remove how to order",
"i dont need the opening hours",
"delete itemx",
"share wala button hatao",
"the moving text is annoying, remove it",
"the {s} is annoying",
"i dont like the {s}",
"{s} is annoying remove it",
"{s} acha nahi lag raha hata do"
],
"show": [
"can i have the map back",
"naqsha wapas laga dein"
],
"headline": [
"change the headline to real food, real fast",
"upar likho garam garam naan",
"make the top text say welcome to janan",
"headline should be taste of peshawar",
"سب سے اوپر لکھیں مزے دار کھانا"
],
"name": [
"change the restaurant name to janan foods",
"naam ali sweets kr do",
"it should be called janan grill",
"دکان کا نام جنان فوڈز کر دیں"
],
"price": [
"itemx should cost 40",
"make itemx 1200",
"itemx ki price 900 kar dein",
"itemx is 400 now",
"نان 50 کا کر دیں",
"نان # کا کر دیں",
"{i} # روپے"
],
"add": [
"add fries 150 and cold drink 80",
"put lassi on the menu for 120",
"lassi 100 bhi add kar dein",
"we do chapli kebab as well 250",
"also add mango lassi 3.50 and salad 2",
"چپلی کباب 250 شامل کریں",
"we do {i} as well #",
"we also do {i} #",
"ab {i} bhi hai #"
],
"phone": [
"our whatsapp is 0300 7654321",
"number change karo 03001112233",
"change whatsapp to +44 7700 900123"
],
"area": [
"we are on green street, london",
"address is 12 high street, bradford",
"dukaan saddar mein hai"
],
"hours": [
"we're open 12pm till 11pm",
"timing 11 se 12 kar do",
"open from 9am to 5pm",
"raat 1 baje band hoti hai"
],
"lang": [
"turn it into english",
"urdu mein kar dein",
"make the site urdu",
"انگلش میں کر دیں",
"انگلش میں کر دیں",
"انگلش",
"english mein",
"angrezi mein karo",
"roman mein likho"
],
"mainphoto": [
"use a different picture at the top",
"make photo 3 the main one",
"the top picture is ugly, use another"
],
"undo": [
"no go back to how it was",
"pehle wala theek tha",
"revert",
"undo karo",
"revert",
"revert it",
"undo last change",
"last wala wapas"
],
"reset": [
"start from the beginning",
"clear everything and begin again"
],
"none": [
"can customers pay by card",
"add my tiktok",
"how do i put it on the internet",
"who made you",
"what is the weather",
"mera naam kya hai",
"can i take bookings on this",
"make a tiktok video for me",
"is this free",
"add a newsletter signup",
"bohat shukriya bhai",
"translate this into french",
"add a newsletter",
"add a signup form",
"translate it into french",
"translate into arabic",
"arabic mein karo",
"add a popup",
"add a map of the world tour",
"add live chat",
"add a blog",
"add delivery"
],
"story": [
"write in the story we opened in 1998"
]
}
for k, v in MORE.items(): D[k] += ';' + ';'.join(v)
LATER = """dark|can we have it in dark please
light|bohat andhera lag raha hai, thora light karein
color|colour blue kardo yaar
color|بٹن سنہری کر دیں
color|make everything pink
style|i prefer a different layout
better|can you make it a bit fancier overall
textup|bigger words please
textup|لکھائی تھوڑی بڑی کریں
photoup|photos ko bara dikhao
photodown|the images take too much space
round|smooth out the corners
up|gallery upar shift karo
up|bring the story to the top
down|put the map at the very end
hide|please get rid of the photos section
hide|cancel itemx from the list
hide|kahani wala hissa nahi chahiye
show|put the opening times back on
headline|change the main line to Peshawari taste in Ilford
headline|bari line badal ke Aao khao likho
name|rename to Janan Restaurant
price|itemx 500 ki hai
price|change itemx price to 45
add|menu mein halwa 200 likh do
add|add mint tea 2.50
phone|mera number 0312 4567890 hai
area|shop address: 5 Ilford Lane
hours|we open at 10 and close at 11
lang|can this be in roman urdu
mainphoto|cover picture change karo
undo|nahi pehle wala acha tha
reset|sab shuru se
none|link my facebook page
none|will this work on iphone
none|kitne paise lagenge
none|write me a business plan
none|good morning
none|good evening
none|assalam o alaikum
round|smooth corners
photodown|photos take too much space
better|fancier
photoup|tasveer ko bara karo"""
for r in LATER.split("\n"): D[r.split("|")[0]] += ";" + r.split("|")[1].lower()
LEAD = ["", "", "", "", "please ", "can you ", "could you ", "i want you to ", "ok ", "now ", "just ", "yaar ", "bhai ", "ab ", "zara ", "براہ کرم ", "اب ", "no no ", "hey "]
TAIL = ["", "", "", "", " please", " now", " a bit", " yaar", " plz", " jaldi", " thanks", " for me", " پلیز", " na"]
GLUE = {"kar do": ["kr do", "kardo", "krdo", "kar dein", "kar den", "karo", "kar de"], "colour": ["color", "clr"], "photos": ["pics", "pictures", "images"], "tasveerein": ["tasveeren", "taswerein", "tasweer"], "کر دیں": ["کر دو", "کریں", "کردیں", "کرو"], "neeche": ["niche", "nechay"], "bara": ["bada", "barha"], "bari": ["badi", "barhi"], "the ": [""]}

def norm(t):
    t = t.lower()
    for a, b in (("ي", "ی"), ("ك", "ک"), ("ۓ", "ے"), ("ة", "ہ"), ("ه", "ہ"), ("أ", "ا")): t = t.replace(a, b)
    out, num = [], False
    for ch in t:
        o = ord(ch)
        if '0' <= ch <= '9' or 0x660 <= o <= 0x669 or 0x6F0 <= o <= 0x6F9 or ch == '#':
            if not num: out.append(' # ')
            num = True; continue
        num = False
        if 0x64B <= o <= 0x65F or ch in "'’": continue
        out.append(ch if 'a' <= ch <= 'z' or 0x620 <= o <= 0x6D5 else ' ')
    return ''.join(out).split()

def h(s):
    x = 2166136261
    for ch in s: x = ((x ^ ord(ch)) * 16777619) & 0xffffffff
    return (x ^ (x >> 15)) % SIZE

def feats(text):
    w = norm(text)[:24]; f = set()
    for i, a in enumerate(w):
        f.add(h('w' + a)); b = '<' + a + '>'
        for n in (3, 4):
            for j in range(len(b) - n + 1): f.add(h(b[j:j + n]))
        if i: f.add(h('b' + w[i - 1] + ' ' + a))
    return sorted(f)

def fill(t):
    for k, v in (('{c}', C), ('{s}', S), ('{i}', I), ('{t}', T), ('{p}', P), ('{l}', L), ('{w}', W)):
        while k in t: t = t.replace(k, random.choice(v), 1)
    return t
def typo(t):
    if len(t) < 6 or random.random() > .25: return t
    i = random.randrange(1, len(t) - 2); r = random.random()
    if '{' in t: return t
    return t[:i] + t[i + 1:] if r < .4 else t[:i] + t[i] + t[i:] if r < .7 else t[:i] + t[i + 1] + t[i] + t[i + 2:]
def sample(kind):
    t = fill(random.choice(D[kind].split(';')))
    for a, bs in GLUE.items():
        if a in t and random.random() < .5: t = t.replace(a, random.choice(bs))
    return typo(random.choice(LEAD) + t + random.choice(TAIL))

if __name__ == '__main__':
    K = len(KINDS); W_ = np.zeros((SIZE, K), np.float32); B = np.zeros(K, np.float32); G = np.full_like(W_, 1e-3)
    data = [(feats(sample(k)), i) for i, k in enumerate(KINDS) for _ in range(2200)]
    for ep in range(6):
        random.shuffle(data)
        for f, y in data:
            s = 1 / np.sqrt(len(f) or 1); z = W_[f].sum(0) * s + B
            p = np.exp(z - z.max()); p /= p.sum(); p[y] -= 1
            g = p * s; G[f] += g * g
            W_[f] -= .25 * g / np.sqrt(G[f]) + 2e-5 * W_[f]; B -= .02 * p
    scale = float(np.abs(W_).max() / 127); q = np.clip(np.round(W_ / scale), -127, 127).astype(np.int8)
    out = {'kinds': KINDS, 'size': SIZE, 'scale': round(scale, 6), 'bias': [round(float(b), 3) for b in B], 'w': base64.b64encode(q.tobytes()).decode()}
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helper-model.js')
    open(path, 'w').write('/* Made by model/train.py. Do not edit by hand. */\nwindow.helperModel = ' + json.dumps(out) + ';\n')
    print('kinds', K, 'size KB', os.path.getsize(path) // 1024)
