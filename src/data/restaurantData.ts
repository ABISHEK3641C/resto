export type CategoryId =
  | 'litti-chulha'
  | 'bhunjia-kabab'
  | 'champaran-handi'
  | 'mithila-mithai'
  | 'sattu-sharbat';

export interface DishItem {
  id: string;
  categoryId: CategoryId;
  categoryName: string;
  courseNumber: string;
  name: string;
  subtitle: string;
  description: string;
  elements: string[];
  pairing: string;
  dietary: string;
  price: number;
  prepTime: string;
  imageUrl: string;
  motif: 'lotus' | 'tandoor' | 'handi' | 'mithai' | 'chai';
}

export interface MenuCategory {
  id: CategoryId;
  index: string;
  name: string;
  subtitle: string;
  thumbUrl: string;
}

export const RESTAURANT_IMAGES = {
  diningRoom: '/src/assets/images/bihari_dining_room_1796813189153.jpg',
  littiChokha: '/src/assets/images/plate_litti_chokha_1796813190291.jpg',
  sattuTikki: '/src/assets/images/plate_galouti_kebab_1796812592101.jpg',
  botiKachori: '/src/assets/images/plate_bihari_boti_kachori_1796813191464.jpg',
  palakChaat: '/src/assets/images/plate_palak_chaat_1796812594854.jpg',
  tandoorPaneer: '/src/assets/images/plate_indian_tandoor_1796812369751.jpg',
  champaranHandi: '/src/assets/images/plate_champaran_handi_1796813190816.jpg',
  murghNaan: '/src/assets/images/plate_butter_chicken_naan_1796812594165.jpg',
  shahiBiryani: '/src/assets/images/plate_indian_biryani_1796812370392.jpg',
  silaoKhaja: '/src/assets/images/plate_silao_khaja_thekua_1796813191671.jpg',
  khoyaJamun: '/src/assets/images/plate_indian_mithai_1796812370476.jpg',
  aamPannaSattu: '/src/assets/images/plate_aam_panna_sattu_1796813193552.jpg',
  masalaChai: '/src/assets/images/plate_indian_chai_elixir_1796812371286.jpg',
};

export const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'litti-chulha',
    index: '01',
    name: 'Litti & Chulha',
    subtitle: 'Charcoal-roasted wheat littis, desi ghee & smoky chokha',
    thumbUrl: RESTAURANT_IMAGES.littiChokha,
  },
  {
    id: 'bhunjia-kabab',
    index: '02',
    name: 'Kabab & Chaat',
    subtitle: 'Mustard-marinated sigri skewers, palak chaat & sattu kachoris',
    thumbUrl: RESTAURANT_IMAGES.botiKachori,
  },
  {
    id: 'champaran-handi',
    index: '03',
    name: 'Champaran Handi',
    subtitle: 'Whole-garlic clay pot Ahuna curries & Patna feast gravies',
    thumbUrl: RESTAURANT_IMAGES.champaranHandi,
  },
  {
    id: 'mithila-mithai',
    index: '04',
    name: 'Mithila Mithai',
    subtitle: 'Flaky Silao Khaja, embossed Thekua & kesar rabri',
    thumbUrl: RESTAURANT_IMAGES.silaoKhaja,
  },
  {
    id: 'sattu-sharbat',
    index: '05',
    name: 'Sattu & Sharbat',
    subtitle: 'Roasted chana coolers, charred mango panna & kulhad chai',
    thumbUrl: RESTAURANT_IMAGES.aamPannaSattu,
  },
];

export const MENU_DISHES: DishItem[] = [
  // 01. Litti & Chulha
  {
    id: 'desi-ghee-litti-chokha',
    categoryId: 'litti-chulha',
    categoryName: 'Litti & Chulha',
    courseNumber: '01',
    name: 'Desi Ghee Litti Chokha',
    subtitle: 'Roasted Sattu Littis · Smoky Baingan Chokha · Dhaniya Chutney',
    description:
      'Bihar’s iconic wood-ember roasted wheat globes stuffed with spiced roasted chana sattu, dipped generously in pure cow ghee and paired with mustard-oil smoky brinjal-tomato chokha.',
    elements: ['Ghee Wheat Litti', 'Smoky Baingan Chokha', 'Kacchi Ghani Mustard', 'Green Dhaniya'],
    pairing: 'Aam Panna & Jeera Sattu Cooler',
    dietary: 'Vegetarian · Traditional Classic',
    price: 420,
    prepTime: '14 min',
    imageUrl: RESTAURANT_IMAGES.littiChokha,
    motif: 'lotus',
  },
  {
    id: 'sattu-aloo-tikki-paratha',
    categoryId: 'litti-chulha',
    categoryName: 'Litti & Chulha',
    courseNumber: '02',
    name: 'Sattu-Aloo Tikki & Lachha Paratha',
    subtitle: 'Iron Tawa Seared · Pickled Pyaz · Pudina Chutney',
    description:
      'Crisp cast-iron seared patties of roasted gram flour, ajwain, and spiced potato resting over flaky ghee-layered tawa lachha paratha with crisp pickled onion rings.',
    elements: ['Roasted Sattu Tikki', 'Flaky Lachha Paratha', 'Pickled Pyaz', 'Pudina Chutney'],
    pairing: 'Smoked Cardamom Masala Chai',
    dietary: 'Vegetarian · Contains Gluten',
    price: 460,
    prepTime: '12 min',
    imageUrl: RESTAURANT_IMAGES.sattuTikki,
    motif: 'lotus',
  },

  // 02. Kabab & Chaat
  {
    id: 'bihari-boti-sattu-kachori',
    categoryId: 'bhunjia-kabab',
    categoryName: 'Kabab & Chaat',
    courseNumber: '03',
    name: 'Bihari Boti Kebab & Sattu Kachori',
    subtitle: 'Mustard & Poppy Seed Marinade · Puffed Khasta Kachori',
    description:
      'Charcoal-charred Bihari boti medallions marinated overnight in stone-ground yellow mustard, papaya, and roasted cumin, served alongside two crisp puffed sattu kachoris.',
    elements: ['Mustard Boti Kebab', 'Khasta Sattu Kachori', 'Pickled Shallots', 'Coriander Glaze'],
    pairing: 'Aam Panna & Jeera Sattu Cooler',
    dietary: 'Chef’s Signature Starter',
    price: 640,
    prepTime: '16 min',
    imageUrl: RESTAURANT_IMAGES.botiKachori,
    motif: 'tandoor',
  },
  {
    id: 'patna-palak-patta-chaat',
    categoryId: 'bhunjia-kabab',
    categoryName: 'Kabab & Chaat',
    courseNumber: '04',
    name: 'Patna Palak Patta & Fig Chaat',
    subtitle: 'Crisp Spinach Fritters · Roasted Jeera Dahi · Tamarind Glaze',
    description:
      'Hand-picked baby spinach leaves crisped in spiced besan batter, layered with whipped cumin curd, sweet-tangy imli chutney, pomegranate rubies, and caramelized figs.',
    elements: ['Crisp Palak Leaf', 'Jeera Dahi', 'Imli Tamarind', 'Pomegranate Rubies'],
    pairing: 'Aam Panna & Jeera Sattu Cooler',
    dietary: 'Vegetarian · Gluten-Free',
    price: 390,
    prepTime: '10 min',
    imageUrl: RESTAURANT_IMAGES.palakChaat,
    motif: 'lotus',
  },
  {
    id: 'chulha-paneer-jhinga-tikka',
    categoryId: 'bhunjia-kabab',
    categoryName: 'Kabab & Chaat',
    courseNumber: '05',
    name: 'Chulha Paneer & Roasted Tikka',
    subtitle: 'Sarson & Ajwain Rub · Mint Chutney · Pickled Onion',
    description:
      'Artisanal cottage cheese and spiced coastal tiger prawns glazed in yellow mustard, Kashmiri chilli, and hung curd, roasted over open sigri embers until charred.',
    elements: ['Sarson Paneer', 'Sigri Tiger Prawns', 'Ajwain Hung Curd', 'Pudina Emulsion'],
    pairing: 'Chilled Rosé or Sattu Cooler',
    dietary: 'Gluten-Free · Veg Option Available',
    price: 720,
    prepTime: '15 min',
    imageUrl: RESTAURANT_IMAGES.tandoorPaneer,
    motif: 'tandoor',
  },

  // 03. Champaran Handi
  {
    id: 'champaran-ahuna-mutton',
    categoryId: 'champaran-handi',
    categoryName: 'Champaran Handi',
    courseNumber: '06',
    name: 'Champaran Ahuna Handi Mutton',
    subtitle: 'Whole Garlic Bulb · Mustard Oil · Sealed Clay Handi',
    description:
      'Slow-dum cooked in a dough-sealed earthen handi over glowing charcoal with whole garlic pods, caramelized onions, and fragrant mustard oil, served with saffron-jeera basmati.',
    elements: ['Earthen Handi Mutton', 'Whole Roasted Garlic', 'Kesar Jeera Rice', 'Birista Onions'],
    pairing: '2019 Reserve Shiraz or Jeera Chaas',
    dietary: 'Gluten-Free · Signature Dish',
    price: 980,
    prepTime: '22 min',
    imageUrl: RESTAURANT_IMAGES.champaranHandi,
    motif: 'handi',
  },
  {
    id: 'patna-desi-murgh-naan',
    categoryId: 'champaran-handi',
    categoryName: 'Champaran Handi',
    courseNumber: '07',
    name: 'Patna Desi Murgh & Butter Naan',
    subtitle: 'Slow-Simmered Bhuna Gravy · Blistered Garlic Naan',
    description:
      'Succulent tandoor-seared chicken simmered in rich Bihari bhuna tomato-onion masala finished with roasted kasuri methi and creamy white butter alongside charred garlic naan.',
    elements: ['Desi Murgh Bhuna', 'Kasuri Methi', 'White Makkhan', 'Blistered Garlic Naan'],
    pairing: 'Chilled Rosé or Masala Chai',
    dietary: 'Contains Gluten & Dairy',
    price: 840,
    prepTime: '18 min',
    imageUrl: RESTAURANT_IMAGES.murghNaan,
    motif: 'handi',
  },
  {
    id: 'shahi-handi-biryani-dal',
    categoryId: 'champaran-handi',
    categoryName: 'Champaran Handi',
    courseNumber: '08',
    name: 'Shahi Handi Biryani & Dal Tadka',
    subtitle: 'Kesar Basmati · Copper Katori Dal · Silver Vark',
    description:
      'Aromatic saffron-kissed basmati biryani layered with roasted almonds, crisp birista onions, and edible silver leaf served around a copper bowl of slow-simmered black lentil dal.',
    elements: ['Kesar Basmati', 'Slow-Simmered Dal', 'Toasted Almonds', 'Burani Raita'],
    pairing: 'Jeera Chaas or Shiraz',
    dietary: 'Gluten-Free · Veg & Meat Options',
    price: 890,
    prepTime: '20 min',
    imageUrl: RESTAURANT_IMAGES.shahiBiryani,
    motif: 'handi',
  },

  // 04. Mithila Mithai
  {
    id: 'silao-khaja-thekua',
    categoryId: 'mithila-mithai',
    categoryName: 'Mithila Mithai',
    courseNumber: '09',
    name: 'Silao Khaja, Thekua & Kesar Rabri',
    subtitle: '52-Layer Crisp Pastry · Chhath Thekua · Saffron Pistachio Rabri',
    description:
      'Nalanda’s paper-thin layered Silao Khaja and cardamom-jaggery embossed Thekua plated beside warm slow-thickened kesar rabri, crushed pistachios, rose petals, and gold vark.',
    elements: ['Silao Khaja', 'Cardamom Thekua', 'Kesar Rabri', '24k Gold Vark'],
    pairing: 'Smoked Cardamom Masala Chai',
    dietary: 'Vegetarian · Tree Nuts',
    price: 380,
    prepTime: '8 min',
    imageUrl: RESTAURANT_IMAGES.silaoKhaja,
    motif: 'mithai',
  },
  {
    id: 'khoya-jamun-kesar-malai',
    categoryId: 'mithila-mithai',
    categoryName: 'Mithila Mithai',
    courseNumber: '10',
    name: 'Khoya Gulab Jamun & Kesar Malai',
    subtitle: 'Warm Rose-Syrup Jamun · Whipped Mithila Malai',
    description:
      'Melt-in-the-mouth fresh cow-milk khoya jamun steeped in warm cardamom-rose syrup, balanced with chilled saffron-pistachio malai quenelle and crushed green pistachios.',
    elements: ['Fresh Khoya Jamun', 'Kesar Malai', 'Damascus Rose', 'Roasted Pistachio'],
    pairing: 'Assam First-Flush Tea',
    dietary: 'Vegetarian · Tree Nuts',
    price: 360,
    prepTime: '9 min',
    imageUrl: RESTAURANT_IMAGES.khoyaJamun,
    motif: 'mithai',
  },

  // 05. Sattu & Sharbat
  {
    id: 'aam-panna-sattu-cooler',
    categoryId: 'sattu-sharbat',
    categoryName: 'Sattu & Sharbat',
    courseNumber: '11',
    name: 'Aam Panna & Jeera Sattu Cooler',
    subtitle: 'Chulha-Charred Raw Mango · Roasted Cumin · Fresh Pudina',
    description:
      'Charcoal-roasted green mango pulp blended with toasted chana sattu essence, Himalayan kala namak, and crushed garden mint inside a roasted cumin-crusted crystal coupe.',
    elements: ['Charred Raw Mango', 'Roasted Jeera Rim', 'Kala Namak', 'Fresh Pudina'],
    pairing: 'Pairs Best with Litti Chokha',
    dietary: 'Non-Alcoholic · Vegan',
    price: 290,
    prepTime: '4 min',
    imageUrl: RESTAURANT_IMAGES.aamPannaSattu,
    motif: 'chai',
  },
  {
    id: 'smoked-cardamom-chai',
    categoryId: 'sattu-sharbat',
    categoryName: 'Sattu & Sharbat',
    courseNumber: '12',
    name: 'Smoked Cardamom Masala Chai',
    subtitle: 'Cinnamon Smoke · Crushed Elaichi · Saffron Rose',
    description:
      'Bold single-estate tea infused with green cardamom, star anise, burnt cane jaggery, and aromatic cinnamon wood smoke over crystal ice.',
    elements: ['Assam & Darjeeling', 'Green Elaichi', 'Charred Dalchini', 'Rose Petals'],
    pairing: 'Pairs Best with Silao Khaja',
    dietary: 'Vegan · Gluten-Free',
    price: 320,
    prepTime: '5 min',
    imageUrl: RESTAURANT_IMAGES.masalaChai,
    motif: 'chai',
  },
];

export const KITCHEN_PILLARS = [
  {
    index: '01',
    title: 'Earthen Chulha & Goitha Embers',
    detail:
      'Our littis and baingan roast over gentle smokeless charcoal embers, locking in authentic rustic aroma before a bath in pure desi cow ghee.',
  },
  {
    index: '02',
    title: 'Dough-Sealed Champaran Handis',
    detail:
      'Thick terracotta pots from local Patna potters are sealed with wheat dough so Ahuna mutton and whole garlic bulbs simmer in their own juices.',
  },
  {
    index: '03',
    title: 'Mithila & Magadh Spice Pantry',
    detail:
      'Stone-milled roasted chana sattu, cold-pressed yellow mustard oil, and hand-pounded five-spice panch phoron give every plate its unmistakable Bihari soul.',
  },
];
