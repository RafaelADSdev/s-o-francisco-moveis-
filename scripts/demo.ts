import { rooms, type Stock } from '../src/lib/model'

type Photo = string | number
type Choice = { color:string; hex:string; fabric?:string; size?:string; material?:string; photos:Photo[]; price?:number; promoPrice?:number; stock?:Stock }
type Item = [name:string, room:number, category:string, price:number, photos:Photo[], dimensions:[number,number,number], material:string, description:string, extras?:{variants?:Choice[], promoPrice?:number, pixDiscount?:number, installments?:number, interest?:number, stock?:Stock, stackPix?:boolean}]
const items: Item[] = [
 ['Sofá de 3 lugares',0,'Sofás',1899,[14,7],[250,88,155],'Madeira e espuma de alta densidade','Os assentos profundos deixam espaço para acomodar três pessoas. Almofadas soltas permitem ajustar o apoio das costas.',{variants:[
   {color:'Cinza',hex:'#aba9a5',size:'2,50 m',fabric:'Linho',photos:[14,7]},
   {color:'Caramelo',hex:'#ba8053',size:'2,50 m',fabric:'Suede',price:2099,photos:[19]},
   {color:'Grafite',hex:'#35363c',size:'2,80 m',fabric:'Veludo',price:2499,photos:[13],stock:'order'},
   {color:'Cinza',hex:'#aba9a5',size:'2,80 m',fabric:'Linho',price:2299,photos:[14,7]},
 ]}],
 ['Mesa Aurora com 6 cadeiras',2,'Conjuntos de jantar',2999,[70],[180,76,90],'Madeira e tecido','A mesa retangular reúne seis lugares com assentos estofados e encostos levemente curvos.',{promoPrice:2649}],
 ['Cama Serena queen',1,'Camas',2190,[38],[168,123,216],'Espuma e linho','Cabeceira alta com acabamento acolchoado e base revestida no mesmo tecido. Para colchão queen, vendido à parte.',{pixDiscount:5}],
 ['Poltrona de leitura',0,'Poltronas',790,[29],[77,88,82],'Madeira, espuma e tecido','Encosto envolvente e braços baixos para criar um espaço de leitura junto à janela.',{variants:[
   {color:'Mostarda',hex:'#cf941e',fabric:'Veludo',photos:[29]},
   {color:'Cinza',hex:'#94918e',fabric:'Linho',price:849,photos:[34]},
   {color:'Azul',hex:'#7f9fb8',fabric:'Suede',price:810,photos:[35], stock:'unavailable'},
 ]}],
 ['Cadeira estofada Lia',2,'Cadeiras',300,[74],[48,86,55],'Madeira e linho','Assento acolchoado sobre pés de madeira clara. O valor corresponde a uma unidade.',{installments:6}],
 ['Mesa de cabeceira Nilo',1,'Mesas de cabeceira',359,[61],[43,54,38],'Madeira natural','Uma gaveta para guardar itens de uso diário e um tampo livre para apoiar o livro e a luminária.',{promoPrice:299}],
 ['Cozinha modular Lume',3,'Armários de cozinha',3890,[86],[280,220,60],'MDF e ferragens em aço','Módulos inferiores e aéreos com nichos abertos para as peças que ficam à mão. Bancada e eletrodomésticos vendidos à parte.',{stock:'order',pixDiscount:8}],
 ['Escrivaninha Cavalete',4,'Escrivaninhas',690,[117],[135,75,60],'Madeira maciça','O tampo amplo se apoia em dois cavaletes e deixa a área das pernas livre.',{promoPrice:549}],
 ['Sofá Jardim',0,'Sofás',2390,[0],[210,84,92],'Veludo e madeira','Sofá de três lugares com braços estreitos, pés aparentes e estofado em verde profundo.',{pixDiscount:5}],
 ['Conjunto de jantar Ipê',2,'Conjuntos de jantar',2890,[71,63],[160,75,90],'Madeira de reflorestamento','Tampo liso com bordas retas e seis cadeiras de madeira com assento estofado. O aparador é vendido separadamente.',{promoPrice:2490,stackPix:true,pixDiscount:5}],
 ['Guarda-roupa Horizonte',1,'Guarda-roupas',3150,['x2'],[270,235,60],'MDF e vidro','Espaço para cabides, roupas dobradas e objetos pessoais. Os módulos podem ser combinados conforme a parede.',{stock:'order'}],
 ['Balcão Cozinha Clara',3,'Balcões',1350,[96],[180,87,55],'MDF com acabamento fosco','Balcão branco com gavetas e portas para organizar panelas e louças. Não inclui cuba, pedra ou eletrodomésticos.'],
 ['Buffet ripado',2,'Buffets',1190,['x13'],[160,80,41],'MDF amadeirado','Frente ripada e prateleira interna para louças e travessas. O tampo também funciona como apoio para servir.'],
 ['Poltrona Curva',0,'Poltronas',990,[37],[70,94,85],'Madeira laminada e tecido','Braços contínuos de madeira acompanham a inclinação do encosto alto.',{promoPrice:839}],
 ['Cabeceira Horizonte',1,'Cabeceiras',590,[45],[174,110,12],'Madeira, espuma e veludo','Painel estofado em tom escuro para fixação na parede atrás da cama.'],
 ['Banqueta Alta',3,'Banquetas',259,['x25'],[35,73,35],'Madeira','Assento redondo e apoio para os pés. Confira a altura do balcão antes de escolher.',{installments:4,variants:[
  {color:'Natural',hex:'#e3c9a5',material:'Madeira',photos:['x25']},
  {color:'Mel',hex:'#aa693b',material:'Madeira e aço',photos:['x31'],price:329},
 ]}],
 ['Cadeira de escritório Eva',4,'Cadeiras de escritório',849,[127],[62,104,60],'Tela e polipropileno','Encosto em tela para ventilação e braços de apoio para a rotina à mesa.',{pixDiscount:8,installments:12,interest:6}],
 ['Sofá-cama Porto',0,'Sofás',1599,['x48'],[195,87,90],'Madeira e tecido','Sofá compacto para ambientes que também recebem hóspedes. Verifique o espaço necessário com o assento aberto.',{variants:[
  {color:'Prata',hex:'#bfc3ce',size:'1,95 m',photos:['x48']},
  {color:'Chumbo',hex:'#474752',size:'2,10 m',photos:['x53'],price:1779}
 ]}],
 ['Cadeira Bossa',2,'Cadeiras',289,[77],[46,82,52],'Polipropileno e madeira','Assento em peça única apoiado sobre base de madeira com tirantes em aço.',{promoPrice:229,installments:4}],
 ['Cama de casal Sol',1,'Camas',1490,[57],[148,92,199],'Madeira natural','Estrutura de madeira com cabeceira reta para colchão de casal. O colchão não acompanha a cama.'],
 ['Armário aéreo Areia',3,'Armários de cozinha',980,[94],[150,75,33],'MDF','Módulo superior com portas lisas para aproveitar o espaço acima da bancada.',{promoPrice:849}],
 ['Escrivaninha Brisa',4,'Escrivaninhas',590,[109],[120,75,60],'MDP e aço','Uma superfície clara para distribuir o monitor, o teclado e o material de estudo.'],
 ['Aparador Maré',0,'Aparadores',970,['x17'],[150,77,38],'Madeira e metal','Pés altos deixam o chão livre e o corpo estreito facilita a circulação em corredores.'],
 ['Cadeira concha',2,'Cadeiras',439,[76],[59,83,58],'Veludo e aço','Laterais curvas e costuras verticais formam um assento envolvente para a mesa de jantar.'],
 ['Mesa de cabeceira Lua',1,'Mesas de cabeceira',449,[51],[46,49,39],'MDF','Mesa lateral com espaço fechado para manter a superfície organizada.',{variants:[
  {color:'Branco',hex:'#f6f4ed',photos:[51]},
  {color:'Café',hex:'#4b3832',photos:[58],price:489}
 ]}],
 ['Cozinha modular Natural',3,'Armários de cozinha',4599,[92],[300,225,60],'MDF amadeirado','Portas de acabamento natural e módulos para uma cozinha em U. A composição é ajustada após a conferência das medidas.',{stock:'order',pixDiscount:5}],
 ['Estante biblioteca',4,'Estantes',2590,['x36'],[240,210,36],'MDF amadeirado','Prateleiras abertas em toda a extensão e gavetas inferiores para guardar os itens menores.',{stock:'order'}],
 ['Prateleira dupla',4,'Prateleiras',199,['x37','x44'],[72,63,19],'Madeira','Duas prateleiras ligadas por um apoio vertical para expor livros e pequenos objetos.',{installments:3}],
 ['Guarda-roupa Alba',1,'Guarda-roupas',1890,['x3'],[190,220,58],'MDF','Frentes claras com puxadores alongados e divisórias para separar peças dobradas de roupas penduradas.',{promoPrice:1590}],
 ['Cadeira giratória Noa',4,'Cadeiras de escritório',980,[126],[73,82,68],'Metal e tecido','Base giratória e braços integrados ao encosto para uma sala de reunião ou um canto de leitura.',{stock:'unavailable'}],
]

export const demoItems = items.map(([name, index, category, price, photos, [width,height,depth], material, description, extra],i) => {
  const sku = 'DEMO-' + String(i+1).padStart(3,'0')
  return { name, sku, slug: name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    room:rooms[index], category, price, photos, width, height, depth, material, description,
    featured:i<8, position:(i+1)*10, stock:'available',
    shippingMode:i%5===1?'free':i%5===2?'fixed':'consult', shippingPrice:i%5===2?80:undefined,
    assemblyMode:i%4===2?'fixed':'free', assemblyPrice:i%4===2?65:undefined,
    ...extra,
    variants:extra?.variants?.map((choice,j)=>({...choice, sku:sku+'-'+(j+1)})),
  }
})
