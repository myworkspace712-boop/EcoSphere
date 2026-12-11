import type { Company, Product, WorldwideDestination, CurrencyConfig, AuditRecord, Order, VendorSubOrder } from '../types/index.js';
import { MATE_THE_LABEL_PRODUCTS } from './mateProducts.js';

export const CURRENCIES: Record<string, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', rateAgainstUsd: 1.0, name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', rateAgainstUsd: 0.92, name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', rateAgainstUsd: 0.79, name: 'British Pound' },
  CAD: { code: 'CAD', symbol: 'CA$', rateAgainstUsd: 1.38, name: 'Canadian Dollar' },
  AUD: { code: 'AUD', symbol: 'A$', rateAgainstUsd: 1.52, name: 'Australian Dollar' },
  JPY: { code: 'JPY', symbol: '¥', rateAgainstUsd: 154.5, name: 'Japanese Yen' },
};

export const WORLDWIDE_DESTINATIONS: WorldwideDestination[] = [
  { name: 'United Kingdom', code: 'GB', flag: '🇬🇧', region: 'Europe', shippingCostUsd: 12, freeShippingThresholdUsd: 95, estimatedDeliveryDays: '4-7 days', carbonNeutralCarrier: 'DHL GoGreen & Royal Mail Green Fleet' },
  { name: 'Germany', code: 'DE', flag: '🇩🇪', region: 'Europe', shippingCostUsd: 12, freeShippingThresholdUsd: 95, estimatedDeliveryDays: '4-7 days', carbonNeutralCarrier: 'Deutsche Post DHL GoGreen' },
  { name: 'France', code: 'FR', flag: '🇫🇷', region: 'Europe', shippingCostUsd: 13, freeShippingThresholdUsd: 100, estimatedDeliveryDays: '5-8 days', carbonNeutralCarrier: 'La Poste Colissimo Climat' },
  { name: 'Canada', code: 'CA', flag: '🇨🇦', region: 'North America', shippingCostUsd: 9, freeShippingThresholdUsd: 75, estimatedDeliveryDays: '3-5 days', carbonNeutralCarrier: 'Canada Post EcoRoute' },
  { name: 'Japan', code: 'JP', flag: '🇯🇵', region: 'Asia-Pacific', shippingCostUsd: 16, freeShippingThresholdUsd: 120, estimatedDeliveryDays: '5-8 days', carbonNeutralCarrier: 'Japan Post EcoAir Priority' },
  { name: 'Australia', code: 'AU', flag: '🇦🇺', region: 'Asia-Pacific', shippingCostUsd: 18, freeShippingThresholdUsd: 130, estimatedDeliveryDays: '6-9 days', carbonNeutralCarrier: 'Australia Post Carbon Neutral Parcel' },
  { name: 'Netherlands', code: 'NL', flag: '🇳🇱', region: 'Europe', shippingCostUsd: 12, freeShippingThresholdUsd: 95, estimatedDeliveryDays: '4-6 days', carbonNeutralCarrier: 'PostNL Zero Emission' },
  { name: 'Sweden', code: 'SE', flag: '🇸🇪', region: 'Europe', shippingCostUsd: 14, freeShippingThresholdUsd: 110, estimatedDeliveryDays: '5-8 days', carbonNeutralCarrier: 'Nordic EcoFreight Direct' },
  { name: 'Singapore', code: 'SG', flag: '🇸🇬', region: 'Asia-Pacific', shippingCostUsd: 15, freeShippingThresholdUsd: 115, estimatedDeliveryDays: '5-7 days', carbonNeutralCarrier: 'SingPost Green Packet' },
  { name: 'New Zealand', code: 'NZ', flag: '🇳🇿', region: 'Asia-Pacific', shippingCostUsd: 19, freeShippingThresholdUsd: 135, estimatedDeliveryDays: '7-10 days', carbonNeutralCarrier: 'NZ Post Conscious Cargo' },
  { name: 'Switzerland', code: 'CH', flag: '🇨🇭', region: 'Europe', shippingCostUsd: 14, freeShippingThresholdUsd: 115, estimatedDeliveryDays: '4-7 days', carbonNeutralCarrier: 'Swiss Post Pro Clima' },
  { name: 'United States (Domestic)', code: 'US', flag: '🇺🇸', region: 'North America', shippingCostUsd: 5, freeShippingThresholdUsd: 50, estimatedDeliveryDays: '2-4 days', carbonNeutralCarrier: 'USPS Ground Green & Sendle 100% Offset' },
];

export const INITIAL_COMPANIES: Company[] = [
  {
    id: 'comp-1',
    name: 'Blueland',
    slug: 'blueland',
    headquarters: 'New York, New York',
    state: 'New York',
    city: 'New York City',
    foundedYear: 2019,
    founders: 'Sarah Paiji Yoo & John Mascari',
    tagline: 'Cleaning essentials that eliminate single-use plastics forever.',
    description: 'Blueland revolutionized domestic home cleaning by creating concentrated tablets that dissolve in tap water within forever-reusable shatterproof acrylic and glass sprayers, stopping hundreds of millions of plastic bottles from entering oceans.',
    story: 'After becoming a mother, co-founder Sarah discovered the alarming reality of microplastics in our drinking water and food supply. Blueland was born in NYC with one ironclad rule: zero single-use plastics, verified non-toxic, and Cradle to Cradle Gold certified formulations.',
    logo: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', 'Cradle to Cradle Gold', 'Climate Neutral Certified', '100% Plastic Free', 'Leaping Bunny Cruelty-Free'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 99,
    usEinNumber: 'EIN-83-2947192 (Delaware / NY)',
    carbonNeutralSince: 2020,
    featured: true
  },
  {
    id: 'comp-2',
    name: 'EarthHero',
    slug: 'earthhero',
    headquarters: 'Boulder, Colorado',
    state: 'Colorado',
    city: 'Boulder',
    foundedYear: 2017,
    founders: 'Ryan Lewis',
    tagline: 'A pioneer in 5-pillar verified zero-waste goods.',
    description: 'Based at the foot of the Rocky Mountains, EarthHero vets every product through a 5-pillar sustainability assessment, ensuring renewable materials, safe manufacturing, ethical labor, zero-waste packaging, and end-of-life compostability.',
    story: 'EarthHero was created to make sustainable living effortless for conscious shoppers worldwide. Every item is verified by our Colorado-based environmental auditing team before being added to our worldwide catalog.',
    logo: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', '1% For The Planet', 'Climate Neutral Certified', 'Zero Waste Certified'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 98,
    usEinNumber: 'EIN-82-1094820 (Colorado)',
    carbonNeutralSince: 2018,
    featured: true
  },
  {
    id: 'comp-3',
    name: 'Bureo',
    slug: 'bureo',
    headquarters: 'Ventura, California',
    state: 'California',
    city: 'Ventura',
    foundedYear: 2013,
    founders: 'David Stover, Kevin Ahearn, Ben Kneppers',
    tagline: 'Transforming discarded ocean fishing nets into circular gear.',
    description: 'Bureo invented NetPlus® — an innovative program that recovers derelict commercial fishing nets from coastlines and recycles them into 100% post-consumer recycled nylon goods, sunglasses, and functional everyday tools.',
    story: 'Three passionate surfers witnessed firsthand the devastating toll of ghost fishing nets drifting across the Pacific. Headquartered in California, Bureo partners directly with coastal communities to intercept thousands of tons of plastic waste annually.',
    logo: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', '1% For The Planet', '100% Plastic Free', 'Fair Trade Certified'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 97,
    usEinNumber: 'EIN-46-3918274 (California)',
    carbonNeutralSince: 2017,
    featured: true
  },
  {
    id: 'comp-4',
    name: 'Package Free Shop',
    slug: 'package-free',
    headquarters: 'Brooklyn, New York',
    state: 'New York',
    city: 'Brooklyn',
    foundedYear: 2017,
    founders: 'Lauren Singer',
    tagline: 'Making zero waste and plastic-free living mainstream and accessible.',
    description: 'Founded by zero-waste movement icon Lauren Singer, whose 8-year trash fit into a single mason jar. Package Free offers carefully curated, 100% compostable, plastic-free personal and home goods.',
    story: 'From their warehouse in Brooklyn, Package Free enforces strict zero plastic in their supply chain, shipping orders in 100% recycled paper tape, plant-based water-activated adhesives, and upcycled boxes.',
    logo: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', 'Zero Waste Certified', '100% Plastic Free', 'Leaping Bunny Cruelty-Free'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 100,
    usEinNumber: 'EIN-82-4401923 (New York)',
    carbonNeutralSince: 2019,
    featured: true
  },
  {
    id: 'comp-5',
    name: 'Bee’s Wrap',
    slug: 'bees-wrap',
    headquarters: 'Bristol, Vermont',
    state: 'Vermont',
    city: 'Bristol',
    foundedYear: 2012,
    founders: 'Sarah Kaeck',
    tagline: 'Handcrafted reusable beeswax food storage from green Vermont.',
    description: 'Bee’s Wrap crafts natural, washable, and compostable alternatives to plastic cling wrap using GOTS certified organic cotton, sustainably harvested beeswax, organic plant oils, and tree resin.',
    story: 'Sarah Kaeck discovered that by infusing organic cotton with a natural blend of beeswax and tree resin, food breathes naturally while staying fresh, cutting thousands of linear feet of plastic wrap out of household kitchens worldwide.',
    logo: 'https://images.unsplash.com/photo-1471193945509-9ad0617afabf?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', 'GOTS Organic Cotton', 'USDA Organic', '100% Plastic Free'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 98,
    usEinNumber: 'EIN-45-5602819 (Vermont)',
    carbonNeutralSince: 2015,
    featured: false
  },
  {
    id: 'comp-6',
    name: 'Plaine Products',
    slug: 'plaine-products',
    headquarters: 'Cincinnati, Ohio',
    state: 'Ohio',
    city: 'Cincinnati',
    foundedYear: 2017,
    founders: 'Lindsey & Alison Delaplaine',
    tagline: 'Return, refill, rejoice: 100% circular aluminum bath essentials.',
    description: 'Plaine Products delivers salon-grade vegan shampoo, conditioner, and body wash in durable, endlessly recyclable aluminum bottles. Customers return empties with prepaid carbon-neutral labels for sterilization and reuse.',
    story: 'While living in the Bahamas, Lindsey witnessed ocean currents washing plastic bottles onto once-pristine beaches every day. She partnered with her sister in Ohio to invent a circular refill model that keeps aluminum in continuous reuse.',
    logo: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', '1% For The Planet', 'Leaping Bunny Cruelty-Free', '100% Plastic Free'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 99,
    usEinNumber: 'EIN-81-4928172 (Ohio)',
    carbonNeutralSince: 2018,
    featured: false
  },
  {
    id: 'comp-7',
    name: 'United By Blue',
    slug: 'united-by-blue',
    headquarters: 'Philadelphia, Pennsylvania',
    state: 'Pennsylvania',
    city: 'Philadelphia',
    foundedYear: 2010,
    founders: 'Brian Linton',
    tagline: 'Removes 1 pound of trash from waterways for every product made.',
    description: 'United By Blue creates durable outdoor apparel, bags, and camp goods made exclusively from organic cotton, recycled polyester, deadstock hemp, and salvaged bison fiber, paired with company-hosted volunteer cleanups.',
    story: 'Brian Linton started United By Blue with the commitment that conservation cannot merely be written about—it must be actively cleaned. To date, their cleanup operations have cleared over 4.5 million pounds of trash across American rivers and coasts.',
    logo: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', 'GOTS Organic Cotton', 'Climate Neutral Certified'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 96,
    usEinNumber: 'EIN-27-2819203 (Pennsylvania)',
    carbonNeutralSince: 2016,
    featured: false
  },
  {
    id: 'comp-8',
    name: 'Dropps',
    slug: 'dropps',
    headquarters: 'Philadelphia, Pennsylvania',
    state: 'Pennsylvania',
    city: 'Philadelphia',
    foundedYear: 2006,
    founders: 'Jonathan Propper',
    tagline: 'Pioneering plant-based, plastic-jug-free laundry & dish pods.',
    description: 'Dropps pioneered the original water-soluble detergent pod, packaged solely in 100% recyclable, compostable cardboard boxes. Their formulas are plant-based, cruelty-free, and EPA Safer Choice Certified.',
    story: 'Liquid detergent in bulky plastic jugs is 90% water shipped around the world. Dropps reimagined cleaning with compact dissolvable membranes and zero plastic footprint, shipping from their Pennsylvania solar-powered fulfillment center.',
    logo: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', 'Climate Neutral Certified', 'Leaping Bunny Cruelty-Free', '100% Plastic Free'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 98,
    usEinNumber: 'EIN-20-4829104 (Pennsylvania)',
    carbonNeutralSince: 2017,
    featured: false
  },
  {
    id: 'comp-9',
    name: 'MATE the Label',
    slug: 'mate-the-label',
    headquarters: 'Los Angeles, California',
    state: 'California',
    city: 'Los Angeles',
    foundedYear: 2013,
    founders: 'Kayti O’Connell Carr',
    tagline: 'Clean, non-toxic essentials made from GOTS-certified organic cotton and natural fibers.',
    description: 'MATE the Label is a women-founded, B-Corp certified sustainable apparel brand based in Los Angeles crafting clean everyday essentials, activewear, loungewear, and intimates free from pesticides, PFAS, BPA, and toxic dyes.',
    story: 'Founded by Kayti O’Connell Carr in Los Angeles, MATE the Label is on a mission to dress people cleanly from the inside out using GOTS-certified organic cotton, regenerative natural fibers, low-impact non-toxic dyes, and circular recycling initiatives.',
    logo: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=200&h=200&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=1200&h=450&fit=crop&q=80',
    certifications: ['B-Corp Certified', 'GOTS Organic Cotton', 'Climate Neutral Certified', '1% For The Planet'],
    auditStatus: 'VERIFIED_USA_ECO',
    auditScore: 99,
    usEinNumber: 'EIN-46-5193042 (California)',
    carbonNeutralSince: 2020,
    featured: true
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Zero Waste Starter Cleaning Kit',
    companyId: 'comp-1',
    companyName: 'Blueland',
    price: 38.00,
    category: 'Eco Cleaning',
    shortDescription: '3 Forever Glass & Acrylic spray bottles with non-toxic dissolving refill tablets.',
    description: 'Includes 3 shatter-resistant reusable bottles (Multi-Surface, Bathroom, Glass+Mirror) paired with 3 compostable paper-wrapped cleaning tablet concentrates. Just add warm tap water and drop in the tab. Eliminates single-use plastic bottles from your home permanently.',
    images: [
      'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=800&fit=crop&q=80',
      'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&fit=crop&q=80',
      'https://images.unsplash.com/photo-1563453392212-326f5e854473?w=800&fit=crop&q=80'
    ],
    rating: 4.9,
    reviewCount: 382,
    stock: 84,
    isAvailableWorldwide: true,
    certifications: ['B-Corp Certified', 'Cradle to Cradle Gold', 'Climate Neutral Certified', '100% Plastic Free'],
    ecoFeatures: ['Zero Single-Use Plastic', 'Water-Activated Tablet Chemistry', 'EPA Safer Choice Compliant', 'Non-Toxic Plant Extracts'],
    materials: ['Shatterproof Recycled Tritan', 'Compostable Glassine Wrappers', 'Organic Citric Acid & Surfactants'],
    packagingType: '100% Recycled Kraft Paper',
    plasticSavedLbs: 6.8,
    co2OffsetKg: 12.4,
    featured: true,
    bestSeller: true,
    countryOfOrigin: 'USA'
  },
  {
    id: 'prod-2',
    name: 'Ocean Net Recycled Polarized Sunglasses',
    companyId: 'comp-3',
    companyName: 'Bureo',
    price: 99.00,
    category: 'Outdoor & Everyday',
    shortDescription: 'Handcrafted frames from 100% recycled Chilean & Californian ocean fish nets.',
    description: 'Engineered with NetPlus® 100% recycled nylon frames sourced directly from discarded fishing nets collected along American and Pacific coastlines. Fitted with scratch-resistant, mineral glass polarized UV400 lenses.',
    images: [
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&fit=crop&q=80',
      'https://images.unsplash.com/photo-1508296695146-257a814070b4?w=800&fit=crop&q=80'
    ],
    rating: 4.8,
    reviewCount: 194,
    stock: 45,
    isAvailableWorldwide: true,
    certifications: ['B-Corp Certified', '1% For The Planet', '100% Plastic Free'],
    ecoFeatures: ['Intercepts Ghost Gear', 'Lifetime Warranty Repair Guarantee', 'Zero Virgin Plastic'],
    materials: ['NetPlus® Recycled Ocean Fishnet Nylon', 'Mineral Polarized Glass', 'Stainless Steel Hinges'],
    packagingType: 'Mushroom Mycelium Packaging',
    plasticSavedLbs: 3.5,
    co2OffsetKg: 8.9,
    featured: true,
    bestSeller: true,
    countryOfOrigin: 'USA'
  },
  {
    id: 'prod-3',
    name: 'Handcrafted Vermont Beeswax Food Wrap Set',
    companyId: 'comp-5',
    companyName: 'Bee’s Wrap',
    price: 24.00,
    category: 'Home & Kitchen',
    shortDescription: 'Multi-pack of 3 natural, reusable, compostable food wraps.',
    description: 'Handmade in Bristol, Vermont. Warm with the heat of your hands to mold naturally around bowls, half-cut lemons, fresh artisan bread, or sandwiches. Wash in cool water with gentle soap and reuse for over a year.',
    images: [
      'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?w=800&fit=crop&q=80',
      'https://images.unsplash.com/photo-1471193945509-9ad0617afabf?w=800&fit=crop&q=80'
    ],
    rating: 4.9,
    reviewCount: 461,
    stock: 120,
    isAvailableWorldwide: true,
    certifications: ['B-Corp Certified', 'USDA Organic', 'GOTS Organic Cotton', '100% Plastic Free'],
    ecoFeatures: ['100% Biodegradable & Backyard Compostable', 'Antibacterial Beeswax Coating', 'Replaces 1,200 ft of Cling Wrap'],
    materials: ['GOTS Certified Organic Cotton', 'Responsibly Harvested Beeswax', 'Organic Jojoba Oil', 'Conifer Tree Resin'],
    packagingType: 'Seed-Embedded Plantable Cardboard',
    plasticSavedLbs: 4.2,
    co2OffsetKg: 6.1,
    featured: true,
    bestSeller: false,
    countryOfOrigin: 'USA'
  },
  {
    id: 'prod-4',
    name: 'Circular Refillable Shampoo & Conditioner Duo',
    companyId: 'comp-6',
    companyName: 'Plaine Products',
    price: 46.00,
    category: 'Personal Care & Wellness',
    shortDescription: 'Salon-grade botanical formula in 16oz endlessly recyclable aluminum bottles.',
    description: 'Nourishing aloe and green tea formula that leaves hair silky and healthy without silicones, sulfates, or synthetic parabens. When empty, swap the reusable pump onto your refill bottle and recycle or return the aluminum flask.',
    images: [
      'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=800&fit=crop&q=80',
      'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=800&fit=crop&q=80'
    ],
    rating: 4.9,
    reviewCount: 228,
    stock: 62,
    isAvailableWorldwide: true,
    certifications: ['B-Corp Certified', '1% For The Planet', 'Leaping Bunny Cruelty-Free', '100% Plastic Free'],
    ecoFeatures: ['Refillable Closed-Loop Bottle System', 'Biodegradable Plant Ingredients', 'Color-Safe & Vegan'],
    materials: ['Brushed Pure Aluminum (Infinite Recyclability)', 'Organic Aloe Vera Leaf Juice', 'Sacha Inchi Seed Oil'],
    packagingType: '100% Recycled Kraft Paper',
    plasticSavedLbs: 2.9,
    co2OffsetKg: 5.4,
    featured: false,
    bestSeller: true,
    countryOfOrigin: 'USA'
  },
  {
    id: 'prod-5',
    name: 'Plastic-Free Bamboo & Natural Bristle Dental Set',
    companyId: 'comp-4',
    companyName: 'Package Free Shop',
    price: 18.00,
    category: 'Zero Waste Essentials',
    shortDescription: '4 compostable Moso bamboo toothbrushes with castor bean bristles.',
    description: 'Eliminate plastic toothbrushes from landfills forever. Crafted from sustainably harvested Moso bamboo (which pandas don’t eat) and 100% bio-based bristles derived from cold-pressed castor bean oil. Completely compostable handle.',
    images: [
      'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=800&fit=crop&q=80',
      'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&fit=crop&q=80'
    ],
    rating: 4.7,
    reviewCount: 512,
    stock: 150,
    isAvailableWorldwide: true,
    certifications: ['B-Corp Certified', 'Zero Waste Certified', '100% Plastic Free', 'Climate Neutral Certified'],
    ecoFeatures: ['Panda-Safe Moso Bamboo', 'Castor Bean Bio-Bristles', 'Naturally Antimicrobial Handle'],
    materials: ['Certified Organic Bamboo Wood', 'Castor Bean Bio-Nylon', 'Laser-etched Numbering'],
    packagingType: 'Seed-Embedded Plantable Cardboard',
    plasticSavedLbs: 1.8,
    co2OffsetKg: 3.2,
    featured: true,
    bestSeller: false,
    countryOfOrigin: 'USA'
  },
  {
    id: 'prod-6',
    name: 'Plant-Based Laundry Detergent Pods (64 Loads)',
    companyId: 'comp-8',
    companyName: 'Dropps',
    price: 26.00,
    category: 'Eco Cleaning',
    shortDescription: 'Ultra-concentrated botanical enzymes in dissolvable, zero-plastic cardboard box.',
    description: 'Ditch heavyweight plastic detergent jugs. Dropps utilizes advanced bio-enzymatic cleaning agents that power through stubborn stains in cold water. Packaged in a compact, compostable cardboard box that doubles as the shipping parcel.',
    images: [
      'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=800&fit=crop&q=80',
      'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=800&fit=crop&q=80'
    ],
    rating: 4.8,
    reviewCount: 689,
    stock: 95,
    isAvailableWorldwide: true,
    certifications: ['B-Corp Certified', 'Climate Neutral Certified', 'Leaping Bunny Cruelty-Free', '100% Plastic Free'],
    ecoFeatures: ['Dissolves Completely In Cold Water', 'Zero Optical Brighteners', 'EPA Safer Choice Formulated'],
    materials: ['Polyvinyl Alcohol (Water Soluble Bio-film)', 'Coconut-derived Surfactants', 'Recycled Kraft Box'],
    packagingType: '100% Recycled Kraft Paper',
    plasticSavedLbs: 5.4,
    co2OffsetKg: 10.2,
    featured: false,
    bestSeller: true,
    countryOfOrigin: 'USA'
  },
  ...MATE_THE_LABEL_PRODUCTS,
  {
    id: 'prod-8',
    name: 'Stainless Steel Insulated Zero Waste Bento Box',
    companyId: 'comp-2',
    companyName: 'EarthHero',
    price: 34.00,
    category: 'Home & Kitchen',
    shortDescription: 'Leakproof 3-compartment food-grade 18/8 stainless steel container.',
    description: 'Designed in Colorado to replace disposable plastic meal prep containers and zip bags. Features removable silicone seal, stackable compartments, and a dishwasher-safe brushed stainless body that lasts for decades.',
    images: [
      'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=800&fit=crop&q=80'
    ],
    rating: 4.8,
    reviewCount: 310,
    stock: 75,
    isAvailableWorldwide: true,
    certifications: ['B-Corp Certified', '1% For The Planet', '100% Plastic Free', 'Zero Waste Certified'],
    ecoFeatures: ['BPA & Phthalate Free', 'Infinitely Recyclable Steel', 'Leakproof Platinum Silicone Gasket'],
    materials: ['Food-Grade 18/8 304 Stainless Steel', 'Pure Food Grade LFGB Silicone'],
    packagingType: 'Plastic-Free Aluminum Tin',
    plasticSavedLbs: 8.5,
    co2OffsetKg: 7.6,
    featured: false,
    bestSeller: false,
    countryOfOrigin: 'USA'
  }
];

export const INITIAL_AUDIT_LOGS: AuditRecord[] = [
  {
    id: 'aud-101',
    timestamp: '2026-11-20 14:32',
    companyName: 'Blueland',
    companyId: 'comp-1',
    inspector: 'Dr. Clara Vance (Chief Eco Compliance Officer)',
    criteriaChecked: 'Delaware / NY Entity Registration & Cradle to Cradle Gold renewal',
    complianceRating: 100,
    status: 'PASSED',
    notes: 'Complete supply chain audit passed. All tablet binders certified 100% plant-based and zero microplastics.',
    verificationEvidence: 'Certificate #US-C2C-88219 verified on global register.'
  },
  {
    id: 'aud-102',
    timestamp: '2026-11-18 09:15',
    companyName: 'Bureo',
    companyId: 'comp-3',
    inspector: 'Marcus Reyes (Materials Integrity Auditor)',
    criteriaChecked: 'California HQ & NetPlus® Ocean nylon chain of custody verification',
    complianceRating: 98,
    status: 'PASSED',
    notes: 'Traceability verified from coastal Pacific net recovery stations to California manufacturing facilities.',
    verificationEvidence: 'Global Recycled Standard (GRS) Certificate #BUREO-US-492.'
  },
  {
    id: 'aud-103',
    timestamp: '2026-11-12 16:40',
    companyName: 'Bee’s Wrap',
    companyId: 'comp-5',
    inspector: 'Elena Rostova (USDA Organic Specialist)',
    criteriaChecked: 'Vermont facility GOTS organic cotton & sustainable beeswax sourcing',
    complianceRating: 99,
    status: 'PASSED',
    notes: '100% pesticide-free organic beeswax tested. All workers compensated with Vermont living-wage standard.',
    verificationEvidence: 'USDA Organic / OTCO Cert #VT-99381.'
  },
  {
    id: 'aud-104',
    timestamp: '2026-11-05 11:22',
    companyName: 'Cascade Living LLC (Applicant)',
    companyId: 'comp-pending-1',
    inspector: 'Marcus Reyes',
    criteriaChecked: 'Eco Manufacturing Proof & Zero Synthetic Fragrance rule',
    complianceRating: 62,
    status: 'FLAGGED',
    notes: 'Application flagged: Found undeclared synthetic polyacrylate binder in laundry sheets. Rejected until reformulated to 100% eco.',
    verificationEvidence: 'Lab chemical mass spectrometry report #MS-4412.'
  }
];

function buildMockVendorSubOrders(order: Omit<Order, 'subOrders'>): VendorSubOrder[] {
  const grouped = new Map<string, { vendorName: string; items: Order['items'] }>();
  for (const item of order.items) {
    const vendorId = item.product.companyId;
    const vendorName = item.product.companyName;
    const existing = grouped.get(vendorId);
    if (existing) {
      existing.items.push(item);
    } else {
      grouped.set(vendorId, { vendorName, items: [item] });
    }
  }

  const subOrders: VendorSubOrder[] = [];
  let idx = 1;
  for (const [vendorId, group] of grouped.entries()) {
    subOrders.push({
      id: `sub-${order.id}-v${idx}`,
      subOrderNumber: `${order.orderNumber}-V${idx}`,
      parentOrderId: order.id,
      parentOrderNumber: order.orderNumber,
      vendorId,
      vendorName: group.vendorName,
      items: group.items,
      subtotal: Number(group.items.reduce((s, it) => s + it.product.price * it.quantity, 0).toFixed(2)),
      status: order.status,
      paymentStatus: order.paymentStatus || 'paid',
      trackingNumber: `${order.trackingNumber}-V${idx}`,
      plasticEliminatedLbs: Number(
        group.items.reduce((s, it) => s + (it.product.plasticSavedLbs || 1.5) * it.quantity, 0).toFixed(1)
      ),
      co2OffsetKg: Number(
        group.items.reduce((s, it) => s + (it.product.co2OffsetKg || 4.0) * it.quantity, 0).toFixed(1)
      ),
      date: order.date,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      destinationCountry: order.destinationCountry,
      destinationCity: order.destinationCity,
      shippingAddress: order.shippingAddress,
      packagingOption: order.packagingOption,
      currency: order.currency
    });
    idx += 1;
  }
  return subOrders;
}

const RAW_INITIAL_ORDERS: Omit<Order, 'subOrders'>[] = [
  {
    id: 'ord-8001',
    orderNumber: 'ECO-US-89211',
    date: '2026-11-26',
    customerName: 'Sophie Van Der Meer',
    customerEmail: 'sophie.meer@amsterdam.nl',
    destinationCountry: 'Netherlands',
    destinationCity: 'Amsterdam',
    shippingAddress: 'Prinsengracht 412',
    items: [
      { product: INITIAL_PRODUCTS[0], quantity: 1 },
      { product: INITIAL_PRODUCTS[2], quantity: 2 }
    ],
    subtotal: 86.00,
    shippingFee: 12.00,
    packagingOption: 'Mushroom Mycelium Packaging',
    total: 98.00,
    currency: 'EUR',
    status: 'Shipped Carbon-Neutral',
    paymentStatus: 'paid',
    paymentIntentId: 'pi_mock_8001_amsterdam',
    plasticEliminatedLbs: 15.2,
    co2OffsetKg: 24.6,
    trackingNumber: 'POSTNL-ECO-44910281'
  },
  {
    id: 'ord-8002',
    orderNumber: 'ECO-US-89212',
    date: '2026-11-27',
    customerName: 'Kenji Takahashi',
    customerEmail: 'kenji.t@tokyo.ac.jp',
    destinationCountry: 'Japan',
    destinationCity: 'Tokyo',
    shippingAddress: '3-14-1 Roppongi, Minato-ku',
    items: [
      { product: INITIAL_PRODUCTS[1], quantity: 1 }
    ],
    subtotal: 99.00,
    shippingFee: 16.00,
    packagingOption: '100% Recycled Kraft Paper',
    total: 115.00,
    currency: 'JPY',
    status: 'Eco-Packed',
    paymentStatus: 'paid',
    paymentIntentId: 'pi_mock_8002_tokyo',
    plasticEliminatedLbs: 3.5,
    co2OffsetKg: 8.9,
    trackingNumber: 'JP-AIR-ECO-99410'
  },
  {
    id: 'ord-8003',
    orderNumber: 'ECO-US-89213',
    date: '2026-11-28',
    customerName: 'Oliver Sterling',
    customerEmail: 'oliver.sterling@oxford.uk',
    destinationCountry: 'United Kingdom',
    destinationCity: 'Oxford',
    shippingAddress: '14 St Giles Street',
    items: [
      { product: INITIAL_PRODUCTS[4], quantity: 2 },
      { product: INITIAL_PRODUCTS[5], quantity: 1 }
    ],
    subtotal: 62.00,
    shippingFee: 12.00,
    packagingOption: 'Seed-Embedded Plantable Cardboard',
    total: 74.00,
    currency: 'GBP',
    status: 'Processing',
    paymentStatus: 'paid',
    paymentIntentId: 'pi_mock_8003_oxford',
    plasticEliminatedLbs: 9.0,
    co2OffsetKg: 16.6,
    trackingNumber: 'ROYALMAIL-ECO-88129'
  }
];

export const INITIAL_ORDERS: Order[] = RAW_INITIAL_ORDERS.map((order) => ({
  ...order,
  subOrders: buildMockVendorSubOrders(order)
}));
