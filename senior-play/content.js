// 문제 내용만 모아 둔 파일. 문제를 늘리거나 바꿀 때는 여기만 고치면 된다.

// 사물 무리: id:이름. 사진은 pics.js의 같은 id를 쓴다.
// 틀린 카드는 이 무리를 보고 그때그때 고른다(쉬운 단계는 다른 무리, 어려운 단계는 같은 무리에서).
const GROUPS = {
  fruit:  { apple:'사과', pear:'배', grape:'포도', berry:'딸기', banana:'바나나', melon:'수박', persimmon:'감', tangerine:'귤', peach:'복숭아', chamoe:'참외' },
  veg:    { carrot:'당근', potato:'감자', onion:'양파', garlic:'마늘', scallion:'대파', zucchini:'애호박', cucumber:'오이', eggplant:'가지', cabbage:'배추', radish:'무', sweetpotato:'고구마', pumpkin:'호박', corn:'옥수수', tomato:'토마토', pepper:'고추', shiitake:'버섯' },
  beast:  { rabbit:'토끼', elephant:'코끼리', cow:'소', pig:'돼지', horse:'말', tiger:'호랑이', goat:'염소', dog:'개', cat:'고양이', turtle:'거북이', frog:'개구리', sheep:'양', monkey:'원숭이' },
  bird:   { duck:'오리', rooster:'닭', chick:'병아리', magpie:'까치', owl:'부엉이' },
  flower: { sunflower:'해바라기', rose:'장미', tulip:'튤립', blossom:'벚꽃' },
  ride:   { bus:'버스', car:'자동차', train:'기차', bike:'자전거', truck:'트럭', airplane:'비행기', ship:'여객선' },
  wear:   { shirt:'윗옷', pants:'바지', socks:'양말', gloves:'장갑', hat:'모자', coat:'외투', hanbok:'저고리', shoe:'구두', gomusin:'고무신', glasses:'안경', gat:'갓', jipsin:'짚신', ring:'반지' },
  kitchen:{ teapot:'주전자', pot:'가마솥', bowl:'사발', spoon:'수저', mortar:'절구', bucket:'양동이', basket:'바구니', board:'도마', paddle:'주걱', onggi:'항아리' },
  house:  { clock:'시계', phone:'전화기', radio:'라디오', tv:'텔레비전', efan:'선풍기', iron:'다리미', sewing:'재봉틀', chair:'의자', pillow:'베개', lantern:'등불' },
  tool:   { hammer:'망치', scissors:'가위', broom:'빗자루', key:'열쇠', umbrella:'우산', pencil:'연필', comb:'참빗', fan:'부채', bag:'가방', book:'책', thread:'실', needle:'바늘', padlock:'자물쇠', hoe:'호미' },
  music:  { drum:'북', janggu:'장구', bell:'종' },
  food:   { rice:'밥', kimbap:'김밥', noodle:'국수', songpyeon:'송편', cake:'케이크', donut:'도넛', stew:'찌개' },
  wash:   { soap:'비누', toothbrush:'칫솔', towel:'수건', toothpaste:'치약', washboard:'빨래판' },
  play:   { kite:'연', yut:'윷', top:'팽이' },
  // 아래 둘은 틀린 카드로 저절로 나오지 않는다
  grocery:{ tofu:'두부', kimchi:'김치', seaweed:'미역', ricecake:'떡', egg:'달걀', meat:'고기', fish:'고등어', chestnut:'밤', peanut:'땅콩', honey:'꿀', milk:'우유' },
  etc:    { bird:'새', rain:'비', sprout:'새싹', maple:'단풍', snowman:'눈사람', letter:'편지', postbox:'우체통', house:'초가집', wheat:'벼', butterfly:'나비', candle:'촛불', moon:'보름달', jige:'지게', sun:'해', bee:'벌', dragonfly:'잠자리', crab:'게', nail:'못', cane:'지팡이', briquette:'연탄', abacus:'주판' }
};
const NAMES = Object.assign({}, ...Object.values(GROUPS));
// 장보기 가격표에 이름과 함께 적는 단위(없으면 이름만). 글자를 바꾸면 index.html의 '장터 글씨' 글꼴에 그 글자가 들어 있는지 확인할 것
const UNITS = { tofu:'한 모', grape:'한 송이', meat:'한 근', gomusin:'한 켤레', cabbage:'한 포기', fish:'한 마리', kimbap:'한 줄', noodle:'한 그릇', socks:'한 켤레', scallion:'한 단', shoe:'한 켤레', songpyeon:'한 접시', book:'한 권', milk:'한 병', gloves:'한 켤레', onion:'한 망', chestnut:'한 되', towel:'한 장', honey:'한 병' };
// 서로 닮아서 함께 내면 헷갈리는 것들
const ALIKE = [['apple', 'peach', 'tomato', 'persimmon', 'tangerine', 'onion', 'pear', 'moon'], ['pot', 'stew', 'bowl', 'rice'], ['bird', 'magpie'], ['zucchini', 'cucumber', 'eggplant'], ['bus', 'truck', 'car'], ['shirt', 'coat', 'hanbok'], ['drum', 'janggu'], ['pumpkin', 'zucchini'], ['potato', 'sweetpotato'], ['shoe', 'gomusin', 'jipsin'], ['hat', 'gat'], ['goat', 'sheep'], ['board', 'paddle'], ['needle', 'thread'], ['padlock', 'key'], ['toothbrush', 'toothpaste'], ['moon', 'sun'], ['pot', 'onggi', 'mortar'], ['fan', 'efan'], ['noodle', 'rice'], ['lantern', 'candle'], ['chick', 'duck', 'rooster', 'magpie']];
// 음식에 넣을 수 없는 물건 / 국이나 반찬에 안 넣는 과일과 간식
const NOTFOOD = ['gomusin', 'clock', 'key', 'umbrella', 'scissors', 'hat', 'shoe', 'bell', 'glasses', 'gloves', 'hammer', 'socks', 'iron', 'comb', 'soap', 'toothbrush', 'pencil', 'phone', 'towel', 'pillow', 'bag', 'radio'];
const SWEETS = ['melon', 'donut', 'berry', 'cake', 'banana', 'grape', 'persimmon', 'tangerine', 'peach', 'chamoe'];
const SAVORY = ['scallion', 'garlic', 'fish', 'cabbage', 'potato', 'onion', 'meat', 'kimchi'];

// 풍경 사진(조각 퍼즐용)
const SCENE = f => `art/${f}.jpg`;
const PLACES = {
  farm:'소로 밭 가는 날', sea:'바닷가 등대', jang:'장독대', autumn:'단풍 든 가을', winter:'눈 내린 궁궐',
  palace:'연못가 경회루', street:'한옥 골목길', boat:'고깃배 모인 항구', canola:'노란 꽃밭', valley:'설악산 바위', temple:'국화 핀 절 마당',
  steam:'증기 기관차', azalea:'철쭉 핀 산', snow:'눈 덮인 초가집', beach:'해운대 바닷가', wall:'수원 화성', jeju:'제주 돌하르방', dance:'풍물놀이 한마당', lotus:'연꽃 핀 연못',
  railblossom:'벚꽃 핀 철길', cheomseong:'경주 첨성대', bulguksa:'경주 불국사', fandance:'고운 부채춤', falls:'시원한 폭포', tulips:'튤립 꽃밭', puppies:'강아지 두 마리', bridge:'부산 광안대교', ducks:'나무 원앙 한 쌍', balloons:'하늘에 뜬 풍선', cosmos:'코스모스 꽃밭', flowerhall:'꽃 화분 놓인 절'
};
// 숫자 잇기: 사진 윤곽을 따라 찍은 점(가로·세로 %). 차례로 6개, 9개, 12개, 14개짜리. r은 가로÷세로
const DOTS = {"rabbit":{"r":0.903,"p":[[[67,0],[99,45],[75,89],[8,92],[5,46],[58,32]],[[67,0],[99,45],[75,89],[41,99],[8,92],[0,74],[5,46],[28,30],[58,32]],[[67,0],[78,23],[99,45],[79,74],[75,89],[41,99],[8,92],[0,75],[5,46],[28,30],[58,32],[54,10]],[[67,0],[78,23],[93,31],[99,45],[78,76],[75,89],[61,96],[41,99],[8,92],[0,75],[5,46],[28,30],[58,32],[54,9]]]},"duck":{"r":1.308,"p":[[[87,0],[84,63],[76,96],[2,76],[45,44],[70,33]],[[87,0],[88,54],[76,96],[58,85],[39,88],[2,76],[20,67],[52,38],[70,33]],[[87,0],[88,54],[76,76],[76,96],[58,85],[42,89],[2,76],[20,68],[31,54],[53,37],[70,33],[76,14]],[[87,0],[96,16],[86,28],[88,54],[74,78],[76,96],[58,85],[44,89],[2,76],[20,68],[31,54],[53,37],[70,33],[76,12]]]},"teapot":{"r":1.206,"p":[[[8,25],[31,94],[98,94],[96,43],[74,22],[29,49]],[[8,25],[29,49],[51,22],[74,22],[96,43],[98,94],[69,99],[31,94],[27,72]],[[8,25],[22,33],[29,49],[51,22],[74,22],[96,43],[100,66],[98,94],[69,99],[31,94],[27,72],[14,59]],[[8,25],[21,31],[29,49],[43,35],[51,22],[74,22],[83,35],[96,43],[100,66],[98,94],[69,99],[31,94],[27,72],[14,59]]]},"turtle":{"r":1.316,"p":[[[35,1],[72,15],[98,70],[51,99],[5,71],[14,22]],[[35,1],[54,3],[72,15],[98,70],[66,82],[51,99],[38,80],[5,71],[15,21]],[[35,1],[53,3],[72,15],[91,47],[98,70],[62,83],[51,99],[40,80],[20,73],[5,71],[6,50],[15,21]],[[35,1],[53,3],[72,15],[82,28],[91,47],[98,70],[79,78],[60,84],[51,99],[40,80],[19,73],[5,71],[6,50],[15,21]]]},"cat":{"r":1.493,"p":[[[43,11],[99,2],[89,95],[60,52],[26,86],[1,70]],[[43,11],[77,15],[99,2],[89,95],[60,52],[57,81],[40,58],[26,86],[1,70]],[[43,11],[77,15],[99,2],[86,68],[89,95],[75,84],[60,52],[57,81],[44,56],[26,86],[21,62],[1,70]],[[43,11],[77,15],[99,2],[95,47],[86,68],[89,95],[75,88],[72,62],[60,52],[57,81],[44,56],[26,86],[21,62],[1,70]]]},"elephant":{"r":1.163,"p":[[[31,0],[79,5],[96,80],[70,53],[65,99],[8,86]],[[31,0],[79,5],[96,80],[70,53],[65,99],[54,66],[38,95],[8,86],[1,31]],[[31,0],[79,5],[96,80],[81,81],[70,53],[65,99],[57,63],[38,95],[31,74],[8,86],[1,31],[14,10]],[[31,0],[79,5],[87,23],[87,67],[96,80],[82,83],[70,53],[65,99],[57,63],[44,71],[38,95],[31,74],[8,86],[1,31]]]},"hat":{"r":1.285,"p":[[[56,2],[94,15],[93,63],[34,99],[3,90],[12,25]],[[56,2],[94,15],[100,40],[93,63],[34,99],[3,90],[16,59],[12,25],[40,17]],[[56,2],[81,3],[94,15],[100,40],[93,63],[77,77],[34,99],[3,90],[16,59],[12,25],[25,14],[40,17]],[[56,2],[82,4],[94,15],[100,40],[93,63],[77,77],[63,78],[34,99],[3,90],[16,59],[10,43],[12,25],[26,13],[40,17]]]},"umbrella":{"r":1.02,"p":[[[9,2],[87,14],[99,57],[93,95],[53,75],[17,31]],[[9,2],[46,1],[87,14],[99,57],[93,95],[72,79],[53,75],[41,50],[17,31]],[[9,2],[28,0],[46,1],[87,14],[96,39],[99,57],[98,80],[93,95],[71,79],[53,75],[41,50],[17,31]],[[9,2],[28,0],[46,1],[87,14],[97,43],[99,57],[98,81],[93,95],[71,79],[53,75],[49,62],[41,50],[17,31],[17,17]]]},"pear":{"r":0.937,"p":[[[34,1],[75,6],[98,38],[89,77],[54,99],[1,58]],[[34,1],[75,6],[98,38],[98,60],[89,77],[54,99],[22,92],[1,58],[7,23]],[[34,1],[75,6],[90,19],[98,38],[98,60],[89,77],[71,93],[54,99],[22,92],[1,58],[7,23],[19,9]],[[34,1],[75,6],[90,19],[98,38],[98,60],[89,77],[71,93],[54,99],[22,92],[10,79],[1,58],[1,41],[7,23],[19,9]]]},"airplane":{"r":2.742,"p":[[[8,62],[47,99],[94,74],[95,1],[64,45],[41,39]],[[8,62],[41,39],[63,55],[80,32],[95,1],[94,74],[78,81],[50,99],[23,97]],[[8,62],[28,57],[41,39],[63,55],[80,32],[95,1],[92,38],[94,74],[78,81],[50,99],[37,97],[23,97]],[[8,62],[29,57],[41,39],[51,55],[63,55],[80,32],[95,1],[92,37],[94,74],[72,84],[61,88],[50,99],[37,97],[23,97]]]},"rooster":{"r":0.869,"p":[[[6,5],[42,46],[94,60],[97,90],[30,86],[1,43]],[[6,5],[28,9],[29,30],[42,46],[94,60],[97,90],[59,76],[30,86],[1,43]],[[6,5],[27,7],[30,33],[42,46],[80,50],[94,60],[97,90],[93,75],[79,84],[52,76],[30,86],[1,43]],[[6,5],[27,7],[26,21],[42,46],[59,53],[80,50],[94,60],[97,90],[90,73],[81,84],[52,76],[30,86],[1,43],[8,30]]]},"iron":{"r":1.986,"p":[[[38,0],[67,2],[93,14],[95,85],[64,100],[1,55]],[[38,0],[67,2],[93,14],[95,85],[64,100],[46,91],[28,80],[1,55],[13,25]],[[38,0],[67,2],[93,14],[98,55],[95,85],[77,83],[64,100],[47,92],[28,80],[15,69],[1,55],[12,26]],[[38,0],[53,1],[67,2],[93,14],[99,59],[95,85],[77,83],[64,100],[47,92],[28,80],[15,69],[1,55],[12,26],[24,11]]]},"maple":{"r":0.983,"p":[[[46,3],[64,25],[90,19],[94,56],[68,77],[5,51]],[[46,3],[66,26],[90,19],[94,56],[68,77],[29,76],[5,51],[24,11],[43,26]],[[46,3],[62,9],[66,26],[90,19],[85,44],[94,56],[68,77],[29,76],[5,51],[18,40],[24,11],[43,26]],[[46,3],[62,9],[66,26],[90,19],[85,45],[94,56],[68,77],[54,71],[29,76],[5,51],[18,40],[13,23],[24,11],[43,26]]]},"pig":{"r":1.97,"p":[[[12,6],[81,20],[94,65],[74,98],[39,93],[6,63]],[[12,6],[28,26],[64,16],[84,22],[94,65],[78,98],[57,82],[39,93],[6,63]],[[12,6],[23,26],[48,21],[64,16],[84,22],[96,37],[94,65],[78,98],[54,81],[39,93],[28,71],[6,63]],[[12,6],[23,26],[48,21],[64,16],[84,22],[96,37],[94,65],[78,98],[66,84],[51,80],[39,93],[29,71],[6,63],[6,31]]]},"horse":{"r":1.086,"p":[[[86,3],[70,98],[61,60],[27,55],[3,98],[4,34]],[[86,3],[97,29],[70,98],[61,60],[27,55],[24,98],[12,69],[3,98],[4,34]],[[86,3],[97,29],[80,39],[70,98],[61,85],[61,60],[27,55],[24,98],[14,66],[3,98],[4,34],[51,29]],[[86,3],[96,13],[97,29],[80,39],[70,98],[61,87],[61,60],[27,55],[24,98],[14,66],[3,98],[4,34],[21,26],[51,29]]]},"apple":{"r":0.81,"p":[[[43,1],[98,34],[66,99],[28,97],[1,52],[8,20]],[[43,1],[85,14],[98,34],[99,55],[93,74],[66,99],[28,97],[1,52],[8,20]],[[43,1],[57,11],[85,14],[98,34],[99,55],[93,74],[82,90],[66,99],[28,97],[1,52],[1,34],[8,20]],[[43,1],[55,10],[85,14],[98,34],[99,55],[93,74],[82,90],[66,99],[28,97],[8,68],[1,52],[1,34],[8,20],[30,10]]]},"shoe":{"r":1.636,"p":[[[40,3],[96,11],[98,57],[67,91],[28,95],[0,60]],[[40,3],[76,16],[96,11],[98,57],[67,91],[47,99],[28,95],[0,60],[28,28]],[[40,3],[65,0],[78,18],[96,11],[98,57],[84,67],[67,91],[43,99],[28,95],[28,69],[0,60],[28,28]],[[40,3],[65,0],[78,18],[96,11],[100,33],[98,57],[85,65],[67,91],[43,99],[28,95],[28,69],[12,72],[0,60],[28,28]]]},"magpie":{"r":1.77,"p":[[[9,1],[32,30],[84,76],[51,64],[27,82],[10,44]],[[9,1],[22,17],[36,36],[67,64],[84,76],[49,64],[27,82],[18,63],[10,44]],[[9,1],[22,15],[36,36],[46,44],[64,62],[84,76],[49,64],[37,69],[27,82],[18,62],[10,44],[8,24]],[[9,1],[21,12],[28,26],[36,36],[46,44],[62,62],[84,76],[72,73],[49,64],[37,69],[27,82],[18,63],[10,44],[8,24]]]},"onggi":{"r":0.772,"p":[[[24,3],[77,2],[98,23],[93,68],[56,99],[2,60]],[[24,3],[84,4],[98,23],[93,68],[78,86],[56,99],[31,96],[2,60],[3,23]],[[24,3],[64,0],[84,4],[98,23],[99,41],[93,68],[78,86],[56,99],[31,96],[12,79],[2,60],[3,23]],[[24,3],[41,1],[64,0],[84,4],[98,23],[99,41],[93,68],[78,86],[56,99],[31,96],[12,79],[2,60],[0,36],[3,23]]]},"banana":{"r":1.527,"p":[[[0,21],[46,99],[81,90],[99,56],[86,1],[35,31]],[[0,21],[35,31],[54,23],[86,1],[99,56],[81,90],[46,99],[21,76],[10,52]],[[0,21],[19,25],[35,31],[54,23],[86,1],[92,22],[99,56],[81,90],[63,99],[46,99],[21,76],[7,43]],[[0,21],[35,31],[54,23],[74,11],[86,1],[93,19],[99,56],[93,75],[81,90],[63,99],[46,99],[34,90],[21,76],[6,42]]]},"dog":{"r":1.314,"p":[[[15,1],[90,33],[86,98],[65,47],[26,93],[2,31]],[[15,1],[32,20],[90,33],[100,66],[86,98],[65,47],[26,93],[29,62],[1,29]],[[15,1],[32,20],[76,21],[90,33],[100,66],[86,98],[65,47],[44,57],[26,93],[29,62],[15,36],[1,29]],[[15,1],[32,20],[76,21],[90,33],[100,66],[89,77],[86,98],[65,47],[43,58],[37,83],[26,93],[29,62],[15,35],[1,29]]]},"sheep":{"r":1.308,"p":[[[24,1],[97,25],[70,94],[37,62],[4,93],[2,28]],[[24,1],[97,25],[70,94],[64,66],[37,62],[28,90],[10,65],[4,93],[2,28]],[[24,1],[71,8],[97,25],[99,46],[80,62],[70,94],[64,66],[37,62],[28,90],[10,65],[4,93],[2,28]],[[24,1],[71,8],[97,25],[99,46],[78,64],[70,94],[64,66],[55,80],[37,62],[23,72],[28,90],[10,65],[4,93],[2,28]]]},"owl":{"r":0.892,"p":[[[40,1],[99,2],[93,67],[56,76],[74,100],[4,72]],[[40,1],[99,2],[93,67],[56,76],[74,100],[36,100],[30,78],[4,72],[3,36]],[[40,1],[99,2],[98,51],[93,67],[56,76],[74,100],[36,100],[30,78],[4,72],[3,36],[28,20],[47,15]],[[40,1],[59,4],[99,2],[93,32],[98,51],[93,67],[56,76],[74,100],[36,100],[30,78],[4,72],[3,36],[28,20],[47,15]]]},"car":{"r":2.754,"p":[[[19,3],[56,4],[99,68],[74,83],[44,86],[18,98]],[[19,3],[56,4],[86,31],[99,68],[83,97],[57,84],[37,85],[18,98],[0,62]],[[19,3],[40,2],[56,4],[69,27],[90,32],[99,68],[84,97],[69,84],[54,85],[33,85],[18,98],[0,62]],[[19,3],[42,2],[56,4],[69,27],[90,32],[99,68],[84,97],[69,84],[48,86],[31,85],[18,98],[9,79],[0,62],[8,32]]]},"cow":{"r":0.82,"p":[[[11,7],[56,98],[60,70],[94,77],[98,36],[46,8]],[[11,7],[46,8],[56,25],[98,36],[94,77],[60,70],[56,98],[40,83],[23,57]],[[11,7],[46,8],[55,24],[82,28],[98,36],[94,77],[60,70],[56,98],[42,89],[37,74],[23,57],[17,42]],[[11,7],[46,8],[55,24],[84,28],[98,36],[94,77],[77,69],[60,70],[56,83],[56,98],[42,91],[38,75],[23,57],[12,20]]]},"gat":{"r":1.333,"p":[[[41,2],[70,7],[93,83],[41,99],[5,82],[9,47]],[[41,2],[70,7],[72,37],[97,58],[93,83],[41,99],[5,82],[2,57],[29,35]],[[41,2],[70,7],[72,37],[87,46],[99,61],[93,83],[74,95],[41,99],[19,93],[5,82],[2,57],[29,35]],[[41,2],[56,0],[70,7],[72,37],[89,48],[99,61],[93,83],[74,95],[41,99],[19,93],[5,82],[2,57],[29,35],[31,14]]]}};

// 활동
const ACTS = [
  // put: 넣을 재료 셋, act: 하는 일(없으면 "끓여요"), bowl: 솥 대신 그릇, no: 틀린 재료를 고를 곳(없으면 과일과 간식)
  { id:'cook', name:'음식 만들기', color:'#96401f', perRound:2,
    items:[
      { dish:'된장찌개', plate:'doen', broth:'#c08a3c', put:['tofu','zucchini','shiitake'] },
      { dish:'비빔밥', plate:'bibim', broth:'#f3ead6', put:['rice','carrot','egg'], act:'비벼요', bowl:1 },
      { dish:'김치찌개', plate:'kimjji', broth:'#d24a2c', put:['kimchi','tofu','meat'] },
      { dish:'고등어조림', plate:'godeung', broth:'#a8481f', put:['fish','radish','pepper'], act:'조려요' },
      { dish:'미역국', plate:'miyeok', broth:'#8d9a62', put:['seaweed','meat','garlic'] },
      { dish:'배추김치', plate:'baechu', broth:'#e9e2cd', put:['cabbage','pepper','garlic'], act:'담가요', bowl:1 },
      { dish:'카레', plate:'curry', broth:'#d79a1e', put:['potato','carrot','meat'] },
      { dish:'과일 화채', plate:'hwachae', broth:'#f3a6ad', put:['melon','pear','peach'], act:'만들어요', bowl:1, no:SAVORY },
      { dish:'떡국', plate:'tteokguk', broth:'#eadfc4', put:['ricecake','egg','scallion'] },
      { dish:'가지볶음', plate:'gajib', broth:'#5a4038', put:['eggplant','pepper','garlic'], act:'볶아요' },
      { dish:'달걀말이', plate:'mari', broth:'#f0d77a', put:['egg','carrot','scallion'], act:'부쳐요', bowl:1 },
      { dish:'오이무침', plate:'oim', broth:'#e9e2cd', put:['cucumber','onion','pepper'], act:'무쳐요', bowl:1 },
      { dish:'떡볶이', plate:'tteokb', broth:'#d8391f', put:['ricecake','scallion','egg'], act:'만들어요' },
      { dish:'버섯전골', plate:'beoseot', broth:'#c7a469', put:['shiitake','cabbage','tofu'] },
      { dish:'김치볶음밥', plate:'kimbokk', broth:'#b8472a', put:['rice','kimchi','egg'], act:'볶아요' },
      { dish:'소고기뭇국', plate:'muguk', broth:'#c8703a', put:['radish','meat','scallion'] },
      { dish:'샐러드', plate:'salad', broth:'#eef0dc', put:['tomato','cucumber','onion'], act:'만들어요', bowl:1 },
      { dish:'갈비찜', plate:'galbijjim', broth:'#6b3a1c', put:['meat','carrot','chestnut'], act:'만들어요' },
      { dish:'달걀국', plate:'dalguk', broth:'#efdc97', put:['egg','scallion','onion'] },
      { dish:'깍두기', plate:'kkakdugi', broth:'#e9e2cd', put:['radish','pepper','scallion'], act:'담가요', bowl:1 },
      { dish:'두부조림', plate:'dubujo', broth:'#8a4a22', put:['tofu','scallion','garlic'], act:'조려요' },
      { dish:'육개장', plate:'yukgae', broth:'#b5331c', put:['meat','scallion','pepper'] },
      { dish:'잡채', plate:'japchae', broth:'#efe4c8', put:['carrot','shiitake','onion'], act:'만들어요', bowl:1 },
      { dish:'청국장', plate:'cheong', broth:'#a97a3a', put:['tofu','onion','pepper'] },
      { dish:'불고기', plate:'bulgogi', broth:'#7a4322', put:['meat','onion','shiitake'], act:'볶아요' },
      { dish:'순두부찌개', plate:'sundubu', broth:'#d24a2c', put:['tofu','egg','scallion'] },
      { dish:'감자조림', plate:'gamjajo', broth:'#8a5426', put:['potato','garlic','onion'], act:'조려요' }, ...MOREFOOD ] },

  { id:'shadow', name:'그림자 찾기', color:'#5b3a66', perRound:5,
    items:['teapot','horse','umbrella','rabbit','scissors','rooster','bike','grape','cat','key','elephant','glasses','chair','magpie','fan','carrot','sewing','duck','pants','banana','hammer','turtle','jige','airplane','hat','pig','mortar','efan','tiger','lantern','goat','bell','gat','jipsin','crab','owl','sheep','kite','onggi','paddle','padlock','monkey','top','abacus'].map(ans => ({ ans })) },

  { id:'odd', name:'다른 하나 찾기', color:'#4c6220', perRound:5,
    // same: 같은 무리 셋, far/near: 다른 하나(쉬움/어려움)
    items:[
      { same:['apple','pear','grape'],        group:'과일', far:'hammer',    near:'carrot' },
      { same:['cow','pig','horse'],           group:'동물', far:'chair',     near:'house' },
      { same:['rose','tulip','sunflower'],    group:'꽃',   far:'scissors',  near:'butterfly' },
      { same:['bus','car','train'],           group:'탈것', far:'corn',      near:'chair' },
      { same:['shirt','pants','socks'],       group:'옷',   far:'melon',     near:'bike' },
      { same:['carrot','radish','cabbage'],   group:'채소', far:'clock',     near:'banana' },
      { same:['dog','cat','rabbit'],          group:'동물', far:'scissors',  near:'tulip' },
      { same:['teapot','pot','bowl'],         group:'부엌 살림', far:'butterfly', near:'hammer' },
      { same:['berry','banana','melon'],      group:'과일', far:'radio',     near:'potato' },
      { same:['airplane','ship','truck'],     group:'탈것', far:'carrot',    near:'house' },
      { same:['duck','rooster','magpie'],     group:'새',   far:'bag',       near:'cat' },
      { same:['potato','onion','garlic'],     group:'채소', far:'umbrella',  near:'egg' },
      { same:['soap','toothbrush','towel'],   group:'씻을 때 쓰는 것', far:'cow', near:'pencil' },
      { same:['rice','kimbap','noodle'],      group:'음식', far:'bus',       near:'soap' },
      { same:['tiger','elephant','goat'],     group:'동물', far:'apple',     near:'truck' },
      { same:['tv','efan','iron'],            group:'전기로 쓰는 물건', far:'grape', near:'candle' },
      { same:['peach','persimmon','tangerine'],group:'과일',far:'shoe',      near:'cabbage' },
      { same:['drum','janggu','bell'],        group:'악기', far:'banana',    near:'clock' },
      { same:['coat','hanbok','pants'],       group:'옷',   far:'rabbit',    near:'pillow' },
      { same:['cucumber','eggplant','zucchini'],group:'채소',far:'chair',    near:'fish' },
      { same:['bag','basket','bucket'],       group:'담는 것', far:'frog',   near:'pillow' },
      { same:['cake','donut','songpyeon'],    group:'간식', far:'shoe',      near:'candle' },
      { same:['blossom','rose','sunflower'],  group:'꽃',   far:'pot',       near:'maple' },
      { same:['bike','bus','airplane'],       group:'탈것', far:'berry',     near:'broom' },
      { same:['hat','gloves','socks'],        group:'몸에 걸치는 것', far:'onion', near:'book' },
      { same:['pumpkin','eggplant','cabbage'],group:'채소', far:'key',       near:'grape' },
      { same:['frog','turtle','cat'],         group:'동물', far:'teapot',    near:'corn' },
      { same:['rice','ricecake','songpyeon'], group:'쌀로 만든 음식', far:'gloves', near:'fish' },
      { same:['chamoe','apple','berry'],      group:'과일', far:'train',     near:'radish' },
      { same:['radio','tv','phone'],          group:'소리 나는 기계', far:'pig', near:'basket' }, ...MOREODD ], hard:[ODDHARD.filter(q => !q.hard), ODDHARD.filter(q => q.hard)] },

  { id:'sound', name:'무슨 소리일까', color:'#8a2f4a', perRound:5,
    // 소리는 snds.js에 있는 같은 이름의 실제 녹음. word: 함께 보여 줄 흉내말, near: 어려운 단계의 틀린 답
    items:[
      { ans:'phone', word:'따르릉', after:'전화가 왔어요.', near:'iron' },
      { ans:'rooster', word:'꼬끼오', after:'닭이 울어요.', near:'pig' },
      { ans:'clock', word:'똑딱똑딱', after:'시계가 가는 소리예요.', near:'comb' },
      { ans:'cow', word:'음매', after:'소가 울어요.', near:'duck' },
      { ans:'train', word:'칙칙폭폭', after:'기차가 달려요.', near:'umbrella' },
      { ans:'rain', word:'쏴아', after:'비가 오네요.', near:'candle' },
      { ans:'cat', word:'야옹', after:'고양이가 울어요.', near:'horse' },
      { ans:'scissors', word:'싹둑싹둑', after:'가위로 잘라요.', near:'pencil' },
      { ans:'pig', word:'꿀꿀', after:'돼지 소리예요.', near:'magpie' },
      { ans:'bell', word:'땡땡땡', after:'종이 울려요.', near:'chair' },
      { ans:'dog', word:'멍멍', after:'개가 짖어요.', near:'rooster' },
      { ans:'hammer', word:'뚝딱뚝딱', after:'망치질을 해요.', near:'umbrella' },
      { ans:'frog', word:'개굴개굴', after:'개구리가 울어요.', near:'cat' },
      { ans:'bird', word:'뻐꾹뻐꾹', after:'뻐꾹새가 울어요.', near:'pig' },
      { ans:'car', word:'빵빵', after:'자동차가 지나가요.', near:'chair' },
      { ans:'duck', word:'꽥꽥', after:'오리가 울어요.', near:'dog' },
      { ans:'drum', word:'둥둥둥', after:'북을 쳐요.', near:'bucket' },
      { ans:'horse', word:'히히힝', after:'말이 울어요.', near:'frog' },
      { ans:'airplane', word:'슈우웅', after:'비행기가 날아가요.', near:'book' },
      { ans:'stew', word:'보글보글', after:'찌개가 끓어요.', near:'kimbap' },
      { ans:'chick', word:'삐악삐악', after:'병아리 소리예요.', near:'cow' },
      { ans:'tiger', word:'어흥', after:'호랑이가 나타났어요.', near:'rabbit' },
      { ans:'janggu', word:'덩덕쿵', after:'장구를 쳐요.', near:'basket' },
      { ans:'ship', word:'뿌우', after:'배가 떠나가요.', near:'house' },
      { ans:'goat', word:'매애', after:'염소가 울어요.', near:'rooster' },
      { ans:'sewing', word:'드르륵드르륵', after:'재봉틀을 돌려요.', near:'comb' },
      { ans:'magpie', word:'깍깍', after:'까치가 울어요.', near:'dog' },
      { ans:'bike', word:'찌르릉', after:'자전거가 지나가요.', near:'chair' },
      { ans:'toothbrush', word:'치카치카', after:'이를 닦아요.', near:'towel' } ] },

  { id:'memory', name:'아까 본 것 찾기', color:'#0b635d', perRound:5,
    // [본 것, 3단계에서 함께 보여 줄 두 번째 물건]
    items:[['melon','key'],['glasses','egg'],['hat','potato'],['radio','umbrella'],['gomusin','apple'],['tiger','bowl'],['banana','clock'],['iron','cabbage'],['cat','hammer'],['fan','tomato'],
      ['train','book'],['corn','pillow'],['teapot','rabbit'],['umbrella','carrot'],['persimmon','sewing'],['efan','grape'],['turtle','comb'],['hanbok','fish'],['tv','radish'],['duck','scissors'],
      ['kimbap','broom'],['airplane','spoon'],['rose','bag'],['janggu','soap'],['cucumber','chair'],['horse','towel'],['lantern','berry'],['pumpkin','shoe'],['bike','songpyeon'],['magpie','phone'],
      ['kite','potato'],['jipsin','clock'],['owl','cake'],['needle','melon'],['onggi','rose'],['monkey','bus'],['ring','corn'],['top','fish'],['sheep','umbrella'],['padlock','banana'],['crab','pencil'],['abacus','tomato']].map(([ans, two]) => ({ ans, two })) },

  { id:'order', name:'순서 맞추기', color:'#74500f', perRound:5,
    // seq: 먼저 보여 줄 것, labels: 그림 아래 글(마지막은 정답 것), ask: 따로 할 말. wrong은 "전혀 다른 것 → 비슷한 것" 순서
    items:[
      { seq:['egg','chick'], ans:'rooster', after:'병아리가 자라서 닭이 됐어요.', wrong:['bus','carrot','apple'] },
      { seq:['sprout'], ans:'tulip', labels:['새싹','꽃'], after:'새싹이 자라서 꽃이 폈어요.', wrong:['shoe','key','potato'] },
      { seq:['sunflower','maple'], labels:['여름','가을','겨울'], ans:'snowman', after:'가을이 가면 겨울이 와요.', wrong:['pig','melon','blossom'] },
      { seq:['apple','grape','apple'], ans:'grape', ask:'번갈아 나와요. 그다음은 무엇일까요?', after:'사과, 포도, 사과, 포도.', wrong:['shoe','clock','apple'] },
      { seq:['wheat','pot'], labels:['벼','밥 짓기','밥'], ans:'rice', after:'맛있는 밥이 됐어요.', wrong:['hammer','cake','corn'] },
      { seq:['pencil','letter'], labels:['편지 쓰기','봉투에 넣기','부치기'], ans:'postbox', after:'우체통에 넣어 부쳤어요.', wrong:['melon','teapot','radio'] },
      { seq:['rain'], labels:['비가 와요','우산 쓰기'], ans:'umbrella', after:'비가 오면 우산을 써요.', wrong:['cake','chair','fan'] },
      { seq:['butterfly','rabbit'], ans:'elephant', ask:'점점 커져요. 그다음은 무엇일까요?', after:'나비, 토끼, 코끼리. 점점 커져요.', wrong:['key','berry','chick'] },
      { seq:['cabbage','pepper'], ans:'kimchi', after:'맛있는 김치가 됐어요.', wrong:['bus','glasses','donut'] },
      { seq:['blossom','sunflower'], labels:['봄','여름','가을'], ans:'maple', after:'여름이 가면 가을이 와요.', wrong:['phone','fish','snowman'] },
      { seq:['socks'], labels:['양말 신기','구두 신기'], ans:'shoe', after:'양말을 신고 구두를 신어요.', wrong:['banana','radio','hat'] },
      { seq:['dog','cat','dog'], ans:'cat', ask:'번갈아 나와요. 그다음은 무엇일까요?', after:'개, 고양이, 개, 고양이.', wrong:['umbrella','potato','dog'] },
      { seq:['pot','rice'], labels:['밥 짓기','밥 푸기','밥 먹기'], ans:'spoon', after:'수저를 들고 맛있게 먹어요.', wrong:['bike','pillow','scissors'] },
      { seq:['soap'], labels:['비누로 씻기','물기 닦기'], ans:'towel', after:'수건으로 물기를 닦아요.', wrong:['train','grape','pencil'] },
      { seq:['maple','snowman'], labels:['가을','겨울','봄'], ans:'blossom', after:'겨울이 가면 봄이 와요.', wrong:['hammer','bag','sunflower'] },
      { seq:['cake'], labels:['케이크','촛불 켜기'], ans:'candle', after:'촛불을 켜고 생일을 축하해요.', wrong:['pants','bus','fish'] },
      { seq:['bike','car'], ans:'ship', ask:'점점 커져요. 그다음은 무엇일까요?', after:'자전거, 자동차, 여객선. 점점 커져요.', wrong:['key','hat','umbrella'] },
      { seq:['rice','toothbrush'], labels:['저녁 먹기','이 닦기','잠자기'], ans:'pillow', after:'베개를 베고 편히 자요.', wrong:['truck','melon','umbrella'] },
      { seq:['rose','sunflower','rose'], ans:'sunflower', ask:'번갈아 나와요. 그다음은 무엇일까요?', after:'장미, 해바라기, 장미, 해바라기.', wrong:['fish','chair','rose'] },
      { seq:['wheat','mortar'], labels:['벼','절구에 찧기','떡'], ans:'ricecake', after:'쫄깃한 떡이 됐어요.', wrong:['glasses','duck','banana'] },
      { seq:['snowman','blossom'], labels:['겨울','봄','여름'], ans:'sunflower', after:'봄이 가면 여름이 와요.', wrong:['spoon','radio','maple'] },
      { seq:['tofu','zucchini'], ans:'stew', labels:['두부','애호박','찌개'], after:'구수한 찌개가 됐어요.', wrong:['shoe','drum','cake'] },
      { seq:['scissors','sewing'], labels:['천 자르기','박음질','완성'], ans:'pants', after:'새 바지가 완성됐어요.', wrong:['fish','onion','teapot'] },
      { seq:['bus','train','bus'], ans:'train', ask:'번갈아 나와요. 그다음은 무엇일까요?', after:'버스, 기차, 버스, 기차.', wrong:['apple','cat','bus'] },
      { seq:['sprout'], labels:['새싹','열매'], ans:'pumpkin', after:'새싹이 자라서 호박이 열렸어요.', wrong:['iron','bell','fish'] },
      { seq:['clock','toothbrush'], labels:['일어나기','이 닦기','아침밥'], ans:'rice', after:'든든하게 아침밥을 먹어요.', wrong:['truck','scissors','moon'] },
      { seq:['soap','iron'], labels:['빨래하기','다림질','옷 입기'], ans:'shirt', after:'깨끗한 옷을 입어요.', wrong:['elephant','grape','teapot'] },
      { seq:['chestnut','potato'], ans:'melon', ask:'점점 커져요. 그다음은 무엇일까요?', after:'밤, 감자, 수박. 점점 커져요.', wrong:['key','berry','peanut'] },
      { seq:['rice','carrot'], ans:'kimbap', after:'맛있는 김밥이 됐어요.', wrong:['hat','clock','cake'] },
      { seq:['drum','bell','drum'], ans:'bell', ask:'번갈아 나와요. 그다음은 무엇일까요?', after:'북, 종, 북, 종.', wrong:['tomato','rabbit','drum'] },
      { seq:['coat','hat'], labels:['외투 입기','모자 쓰기','신발 신기'], ans:'shoe', after:'신발을 신고 나들이를 가요.', wrong:['spoon','tv','pillow'] }, ...MOREORDER ], hard:[ARRANGE] },

  { id:'money', name:'장보기', color:'#2f4a86', perRound:5,
    // lv: 단계별 [값, [틀린 돈…]]
    items:[
      ['tofu',     [1000,[10000]], [2000,[10000,5000]],  [3000,[8000,5000,2000]]],
      ['grape',    [5000,[1000]],  [6000,[1000,10000]],  [7000,[2000,12000,6000]]],
      ['apple',    [10000,[1000]], [5000,[10000,1000]],  [6000,[10000,3000,7000]]],
      ['meat',     [50000,[1000]], [20000,[1000,5000]],  [15000,[50000,5000,12000]]],
      ['gomusin',  [10000,[5000]], [11000,[5000,50000]], [12000,[2000,20000,11000]]],
      ['cabbage',  [5000,[10000]], [4000,[10000,5000]],  [3000,[6000,10000,4000]]],
      ['fish',     [10000,[1000]], [6000,[1000,20000]],  [8000,[5000,3000,7000]]],
      ['egg',      [5000,[50000]], [7000,[1000,10000]],  [8000,[3000,10000,6000]]],
      ['melon',    [10000,[1000]], [20000,[5000,1000]],  [16000,[6000,20000,11000]]],
      ['kimbap',   [5000,[10000]], [3000,[10000,5000]],  [4000,[8000,5000,3000]]],
      ['umbrella', [10000,[1000]], [15000,[1000,50000]], [12000,[2000,15000,11000]]],
      ['tangerine',[5000,[1000]],  [10000,[1000,5000]],  [8000,[3000,10000,7000]]],
      ['noodle',   [5000,[50000]], [6000,[10000,2000]],  [7000,[12000,5000,6000]]],
      ['socks',    [1000,[5000]],  [2000,[5000,10000]],  [3000,[8000,5000,2000]]],
      ['hat',      [10000,[5000]], [15000,[1000,20000]], [16000,[6000,15000,20000]]],
      ['scallion', [1000,[10000]], [3000,[1000,10000]],  [2000,[7000,5000,3000]]],
      ['shoe',     [50000,[5000]], [60000,[10000,5000]], [70000,[20000,50000,60000]]],
      ['songpyeon',[5000,[1000]],  [10000,[5000,2000]],  [7000,[2000,10000,6000]]],
      ['soap',     [1000,[50000]], [2000,[10000,1000]],  [4000,[1000,5000,3000]]],
      ['chamoe',   [10000,[5000]], [12000,[2000,50000]], [11000,[1000,20000,12000]]],
      ['book',     [10000,[1000]], [15000,[5000,1000]],  [13000,[3000,15000,12000]]],
      ['potato',   [5000,[10000]], [4000,[1000,10000]],  [6000,[1000,10000,7000]]],
      ['cake',     [10000,[50000]],[20000,[1000,10000]], [25000,[5000,20000,15000]]],
      ['toothbrush',[1000,[10000]],[3000,[5000,1000]],   [2000,[6000,1000,3000]]],
      ['shirt',    [10000,[1000]], [20000,[5000,50000]], [25000,[15000,50000,20000]]],
      ['peach',    [10000,[5000]], [11000,[1000,20000]], [13000,[3000,10000,12000]]],
      ['milk',     [1000,[10000]], [3000,[10000,1000]],  [4000,[1000,6000,5000]]],
      ['gloves',   [5000,[50000]], [6000,[1000,10000]],  [8000,[3000,10000,7000]]],
      ['onion',    [5000,[1000]],  [4000,[10000,5000]],  [6000,[2000,10000,7000]]],
      ['chestnut', [10000,[1000]], [7000,[1000,20000]],  [8000,[3000,10000,6000]]],
      ['donut',    [1000,[5000]],  [2000,[5000,10000]],  [3000,[1000,8000,2000]]],
      ['towel',    [5000,[10000]], [3000,[1000,10000]],  [4000,[2000,9000,5000]]],
      ['persimmon',[5000,[50000]], [7000,[2000,10000]],  [6000,[1000,10000,8000]]],
      ['honey',    [10000,[1000]], [20000,[5000,50000]], [25000,[15000,20000,30000]]] ].map(([ans, ...lv]) => ({ ans, lv })) },

  { id:'proverb', name:'속담 잇기', color:'#8a3b2f', perRound:5, items:PROVERBS },


  // items: 이럴 땐 무엇(1~3단계), hard: 수수께끼(4단계, 5단계)
  { id:'riddle', name:'수수께끼', color:'#6b4a1c', perRound:5, items:NEEDS, hard:[RIDDLES.filter(q => !q.hard), RIDDLES.filter(q => q.hard)] },

  { id:'all', name:'모두 찾기', color:'#8a2f5e', perRound:4,
    // 1~4단계: 같은 사진을 모두, 5단계: 같은 무리를 모두(CATS)
    items:['apple','cat','umbrella','rose','bus','key','duck','clock','carrot','shoe','butterfly','book','dog','grape','teapot','hat','sunflower','bike','egg','drum','rabbit','banana','glasses','owl','melon','chair','fish','tulip','bell','monkey','kite','pencil'].map(ans => ({ ans })) },

  { id:'pair', name:'짝 찾기', color:'#4a3f86', perRound:5, items:PAIRS, hard:[LINKS.filter(q => !q.hard), LINKS.filter(q => q.hard)] },

  { id:'where', name:'어디 있었을까', color:'#17606e', perRound:4,
    items:['cat','apple','key','clock','bus','rose','umbrella','duck','hat','banana','teapot','rabbit','book','melon','shoe','pig','grape','bell','car','carrot','glasses','owl','cake','iron','tulip','dog','pencil','kite','fish','drum'].map(ans => ({ ans })) },

  { id:'count', name:'몇 개일까', color:'#7a5a00', perRound:5,
    // [사진, 세는 말]: 사진 한 장에 하나만 나온 것만 쓴다
    items:[['apple','개'],['cat','마리'],['pear','개'],['car','대'],['duck','마리'],['umbrella','개'],['onion','개'],['dog','마리'],['egg','개'],['bus','대'],['rabbit','마리'],['potato','개'],['rose','송이'],['pig','마리'],['book','권'],['hat','개'],['cow','마리'],['carrot','개'],['bike','대'],['donut','개'],['chick','마리'],['chair','개'],['sunflower','송이'],['teapot','개'],['turtle','마리'],['bell','개'],['truck','대'],['rooster','마리'],['eggplant','개'],['cabbage','포기'],['butterfly','마리'],['tulip','송이']].map(([ans, unit]) => ({ ans, unit })) },

  { id:'clock', name:'시계 보기', color:'#1f5b46', perRound:5,
    // [시, 3단계의 30분 여부, 4~5단계의 분]
    items:[[3,30,10],[9,30,20],[12,30,15],[6,0,40],[1,30,50],[8,30,5],[10,0,25],[4,30,35],[7,30,45],[2,30,20],[11,30,10],[5,30,55],[9,0,15],[3,0,40],[6,30,25],[12,0,50],[8,0,35],[1,0,20],[10,30,45],[7,0,10],[4,0,5],[2,0,55],[11,0,40],[5,0,15]].map(([h, half, m]) => ({ h, half, m })) },

  // 퍼즐 놀이(boards.js). 카드 뒤집기·길 찾기·틀린 그림 찾기는 할 때마다 새로 섞여 나온다
  { id:'jig', name:'사진 퍼즐', color:'#0b635d', perRound:3, items:Array.from({ length:24 }, (_, i) => ({ i })) },
  { id:'flip', name:'카드 뒤집기', color:'#1f5673', perRound:3, items:['apple','cat','bus','rose','teapot','rabbit','clock','umbrella','duck','melon','drum','hat','bike','carrot','owl','cake','key','sunflower','horse','radio','kite','fish','shoe','book'].map(ans => ({ ans })) },
  { id:'dots', name:'숫자 잇기', color:'#5b3a7a', perRound:3, items:Object.keys(DOTS).map(ans => ({ ans })) },
  { id:'maze', name:'길 찾기', color:'#2c6b2f', perRound:3, items:[
      { ans:'chick', to:'rooster', size:[0.5, 0.98], say:'병아리를 엄마 닭에게 데려다주세요.', after:'엄마를 만났어요.' }, { ans:'cat', to:'fish', size:[0.84, 0.58], say:'고양이를 생선 있는 데로 데려다주세요.', after:'고양이가 신이 났어요.' },
      { ans:'rabbit', to:'carrot', size:[0.76, 0.54], say:'토끼를 당근 있는 데로 데려다주세요.', after:'토끼가 당근을 먹어요.' }, { ans:'dog', to:'house', size:[0.6, 1.06], say:'개를 집으로 데려다주세요.', after:'집에 잘 왔어요.' },
      { ans:'letter', to:'postbox', size:[.5, 1.24], say:'편지를 우체통까지 가져다주세요.', after:'편지를 부쳤어요.' }, { ans:'butterfly', to:'rose', size:[0.5, 0.84], say:'나비를 장미꽃으로 데려다주세요.', after:'나비가 꽃에 앉았어요.' },
      { ans:'monkey', to:'banana', size:[0.86, 0.54], say:'원숭이를 바나나 있는 데로 데려다주세요.', after:'원숭이가 바나나를 먹어요.' }, { ans:'car', to:'house', size:[0.64, 1.06], say:'자동차를 집까지 몰아 주세요.', after:'집에 잘 왔어요.' },
      { ans:'magpie', to:'persimmon', size:[0.74, 0.5], say:'까치를 감 있는 데로 데려다주세요.', after:'까치가 감을 먹어요.' }, { ans:'cow', to:'wheat', size:[0.8, 1.02], say:'소를 논으로 데려다주세요.', after:'논에 잘 왔어요.' },
      { ans:'tiger', to:'ricecake', size:[0.94, 0.56], say:'호랑이를 떡 있는 데로 데려다주세요.', after:'호랑이가 떡을 먹어요.' } ] },
  { id:'diff', name:'틀린 그림 찾기', color:'#7a4313', perRound:3, items:Array.from({ length:40 }, (_, i) => ({ i })) },

  // 색과 모양(boards.js). 조각 그림 말고는 할 때마다 새로 만들어진다
  { id:'peg', name:'모양 끼우기', color:'#8a4a12', perRound:3, items:Array.from({ length:30 }, (_, i) => ({ i })) },
  { id:'pattern', name:'무늬 맞추기', color:'#7a2f6b', perRound:5, items:Array.from({ length:30 }, (_, i) => ({ i })) },
  { id:'copy', name:'똑같이 만들기', color:'#1f5673', perRound:3, items:Array.from({ length:30 }, (_, i) => ({ i })) },
  { id:'pieces', name:'조각 그림', color:'#3d5c1c', perRound:3, items:Array.from({ length:12 }, (_, i) => ({ i })) }
];

// 모두 찾기 5단계: ids 가운데서 정답을, 다른 무리에서 틀린 카드를 고른다. avoid: 정답인지 헷갈릴 만한 것
const CATS = [
  { say:'과일을 모두 찾아보세요.', ids:['apple','pear','grape','banana','persimmon','tangerine','peach','berry'], avoid:['fruit','veg','food','tomato','cake'] },
  { say:'동물을 모두 찾아보세요.', ids:['rabbit','elephant','cow','pig','horse','tiger','goat','dog','cat','sheep','monkey'], avoid:['beast','bird'] },
  { say:'꽃을 모두 찾아보세요.', ids:['sunflower','rose','tulip','blossom'], avoid:['flower'], n:4 },
  { say:'타는 것을 모두 찾아보세요.', ids:['bus','car','train','bike','truck','airplane','ship'], avoid:['ride','beast','play'] },
  { say:'채소를 모두 찾아보세요.', ids:['carrot','potato','onion','garlic','scallion','cucumber','eggplant','cabbage','radish','zucchini'], avoid:['veg','fruit','food'] },
  { say:'몸에 입거나 신는 것을 모두 찾아보세요.', ids:['shirt','pants','socks','coat','hanbok','shoe','gomusin','jipsin'], avoid:['wear','towel','bag','umbrella','sewing','thread','needle','iron'] },
  { say:'새를 모두 찾아보세요.', ids:['duck','rooster','magpie','owl','chick'], avoid:['bird','airplane','kite'], n:4 },
  { say:'먹을 수 있는 것을 모두 찾아보세요.', ids:['rice','kimbap','noodle','cake','donut','apple','corn','melon','songpyeon'], avoid:['food','fruit','veg','beast','bird','flower'] }
];

// 사진 퍼즐: 칸 수(a 2×2, b 3×2, c 3×3, d 4×3)마다 조각끼리 뚜렷이 다른 사진만 골랐다
const PUZZLES = { a:'palace fandance cheomseong jang railblossom steam street snow tulips dance autumn wall valley flowerhall beach puppies falls cosmos balloons bulguksa ducks boat winter jeju'.split(' '), b:'fandance cheomseong palace street steam jang puppies dance bulguksa falls valley flowerhall autumn snow jeju cosmos wall temple winter railblossom boat'.split(' '), c:'palace cheomseong street fandance snow falls dance wall railblossom jeju bulguksa boat valley temple steam jang autumn'.split(' '), d:'cheomseong street fandance jang dance autumn snow falls boat palace jeju valley temple puppies'.split(' ') };

// 좌우를 뒤집으면 바로 티가 나는 사진(틀린 그림 찾기)
const LOPSIDED = 'rabbit duck teapot cat elephant rooster pig horse dog sheep cow car bus truck airplane bike umbrella magpie chick turtle goat tiger banana carrot iron sewing pencil kimono'.split(' ').filter(x => NAMES[x]);

// 첫 화면의 묶음: 인지기능 검사에서 나누는 영역 이름을 따르고, 놀이가 주로 쓰는 능력에 맞춰 나눴다
const SETS = [
  { id:'talk', name:'언어능력', color:'#8a3b2f', acts:['proverb','sound','riddle'] },
  { id:'look', name:'주의력', color:'#1d5673', acts:['diff','all','dots','shadow'] },
  { id:'mind', name:'기억력', color:'#4a3f86', acts:['memory','where','flip','pair'] },
  { id:'shape', name:'공간지각력', color:'#a3521a', acts:['jig','peg','copy','pieces'] },
  { id:'exec', name:'사고력', color:'#8a2f5e', acts:['order','pattern','odd','maze'] },
  { id:'life', name:'일상생활능력', color:'#4c6220', acts:['cook','money','count','clock'] }
];
