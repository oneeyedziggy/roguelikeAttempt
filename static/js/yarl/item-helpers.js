export const getNextInventoryKeyToUse = (inventoryKeys, alphabet) => {
  let lastLetterIndex = -1;
  for (let i = 0; i < inventoryKeys.length; i++) {
    const indexOfCurrentLetterInAlphabet = alphabet.indexOf(inventoryKeys[i]);
    if (indexOfCurrentLetterInAlphabet > lastLetterIndex) {
      lastLetterIndex = indexOfCurrentLetterInAlphabet;
    }
  }

  if (lastLetterIndex < alphabet.length - 1) {
    return alphabet[lastLetterIndex + 1];
  }

  return Array.from(alphabet).find((letter) => {
    return !inventoryKeys.imcludes(letter);
  });
};

export const formatItemList = (itemList, items, alphabet) => {
  const collapsedCategories = itemList.reduce((acc, item) => {
    const itemData = items[item.key];
    if (!acc[itemData.category]) {
      acc[itemData.category] = [{ quantity: 1, key: item.key }];
    } else {
      const exactItemWasIncremented = acc[itemData.category].some(
        (localItem, index) => {
          let didFind = false;
          if (localItem.key === item.key) {
            acc[itemData.category][index].quantity++;
            didFind = true;
          }
          return didFind;
        },
      );
      if (!exactItemWasIncremented) {
        acc[itemData.category].push({ quantity: 1, key: item.key });
      }
    }
    return acc;
  }, {});

  let dataList = {};
  let letterIndex = 0;
  let textList = '';
  for (let category in collapsedCategories) {
    const localItems = collapsedCategories[category];
    if (localItems.length === 1) {
      textList += `${category}:\n`;
    } else if (localItems.length > 1) {
      textList += `${category}s:\n`;
    }
    localItems.map((localItem) => {
      const { quantity, key: itemKey } = localItem;
      const itemData = items[itemKey];
      const { modifier, beattitude, color, type, purpose } = itemData;
      const letter = localItem.letter || alphabet[letterIndex];
      dataList[letter] = {
        quantity: localItem.quantity,
        itemKey: localItem.key,
      };
      const quantityIsPlural = quantity > 1;
      const quantityDisplay = quantityIsPlural ? ` ${quantity}` : ' a';
      const modifierDisplay =
        modifier < 0 ? ` ${modifier}` : modifier > 0 ? ` +${modifier}` : '';
      const beattitudeDisplay = beattitude ? ` ${beattitude}` : '';
      const colorDisplay = color ? ` ${color}` : '';
      const typeDisplay = ` ${type}${quantityIsPlural ? 's' : ''}`;
      const purposeDisplay = purpose ? ` of ${purpose}` : '';
      textList += `  ${letter}.)${quantityDisplay}${modifierDisplay}${beattitudeDisplay}${colorDisplay}${typeDisplay}${purposeDisplay}\n`;
      letterIndex++;
    });
  }

  return { textList, dataList };
};

export const hashItem = (item) => {
  return `${item.category}_${item.modifier}_${item.beattitude}_${item.color}_${item.purpose}_${item.type}`;
};

export const getItemDetails = (charMap) => {
  return {
    [charMap.weapon.char]: {
      variants: {
        sword: {},
        dagger: {},
      },
    },
    [charMap.potion.char]: {
      variants: {
        red: {},
        blue: {},
      },
    },
  };
};

export const addRandomItems = ({
  count,
  player,
  items,
  charMap,
  pushItemToFloorPoint,
}) => {
  let randomPosition;
  const randomItems = [
    {
      category: 'weapon',
      modifier: 3,
      beattitude: 'uncursed',
      color: 'red',
      type: 'knife',
      purpose: 'stabbing',
    },
    {
      category: 'weapon',
      modifier: -2,
      beattitude: 'cursed',
      color: 'blue',
      type: 'flail',
      purpose: 'ice',
    },
    {
      category: 'weapon',
      modifier: -2,
      beattitude: 'cursed',
      color: 'blue',
      type: 'flail',
      purpose: 'ice',
    },
    {
      category: 'potion',
      modifier: -1,
      beattitude: 'cursed',
      color: 'clear',
      type: 'potion',
      purpose: 'hydrating',
    },
    {
      category: 'potion',
      modifier: -1,
      beattitude: 'cursed',
      color: 'clear',
      type: 'potion',
      purpose: 'hydrating',
    },
    {
      category: 'potion',
      modifier: -1,
      beattitude: 'cursed',
      color: 'clear',
      type: 'potion',
      purpose: 'hydrating',
    },
    {
      category: 'potion',
      modifier: 2,
      beattitude: 'blessed',
      color: 'orange',
      type: 'potion',
      purpose: 'juice',
    },
    {
      category: 'potion',
      modifier: 2,
      beattitude: 'blessed',
      color: 'orange',
      type: 'potion',
      purpose: 'juice',
    },
    {
      category: 'potion',
      modifier: 2,
      beattitude: 'blessed',
      color: 'orange',
      type: 'potion',
      purpose: 'juice',
    },
    {
      category: 'potion',
      modifier: 2,
      beattitude: 'blessed',
      color: 'orange',
      type: 'potion',
      purpose: 'juice',
    },
  ];
  let randNum;
  let randItem;
  for (let i = 0; i < count; i++) {
    randomPosition = { x: player.x + 1, y: player.y + 1 };
    randNum = i % randomItems.length;
    randItem = randomItems[randNum];
    const itemKey = hashItem(randItem);
    const pushedItem = { key: itemKey, ...charMap[randItem.category] };
    if (!items[itemKey]) {
      items[itemKey] = randItem;
    }
    pushItemToFloorPoint(randomPosition.x, randomPosition.y, pushedItem);
  }
};

export const generateKeyName = () => {
  const materials = [
    'brass',
    'gold',
    'silver',
    'iron',
    'steel',
    'bronze',
    'copper',
    'iridium',
    'platinum',
    'titanium',
    'ice',
    'wooden',
    'crystal',
    'bone',
    'stone',
    'obsidian',
    'amber',
    'jade',
    'emerald',
    'ruby',
    'sapphire',
    'diamond',
    'pearl',
    'coral',
    'red',
    'blue',
    'green',
    'yellow',
    'purple',
    'orange',
    'pink',
    'black',
    'white',
    'gray',
    'brown',
    'cyan',
    'magenta',
    'violet',
    'indigo',
    'maroon',
    'teal',
  ];

  const adjectives = [
    'square',
    'round',
    'ornate',
    'simple',
    'shiny',
    'dull',
    'polished',
    'rusty',
    'cold',
    'warm',
    'ancient',
    'modern',
    'intricate',
    'plain',
    'decorative',
    'functional',
    'elegant',
    'crude',
    'delicate',
    'sturdy',
    'gleaming',
    'tarnished',
    'engraved',
    'smooth',
    'rough',
    'curved',
    'straight',
    'twisted',
    'spiral',
    'serrated',
    'jagged',
    'smooth',
  ];

  const animals = [
    'chicken',
    'dragon',
    'lion',
    'eagle',
    'wolf',
    'bear',
    'snake',
    'owl',
    'raven',
    'cat',
    'dog',
    'horse',
    'deer',
    'fox',
    'rabbit',
    'fish',
    'shark',
    'whale',
    'elephant',
    'tiger',
    'panther',
    'hawk',
    'falcon',
    'phoenix',
    'griffin',
    'unicorn',
    'serpent',
    'spider',
    'scorpion',
    'bat',
    'rat',
    'mouse',
    'squirrel',
    'badger',
  ];

  const material = materials[Math.floor(Math.random() * materials.length)];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const hasAnimal = Math.random() < 0.4;

  let keyName;
  if (hasAnimal) {
    const animal = animals[Math.floor(Math.random() * animals.length)];
    const article = ['a', 'e', 'i', 'o', 'u'].includes(animal[0]) ? 'an' : 'a';
    keyName = `a ${material} ${adjective} key with ${article} ${animal} on the bow`;
  } else {
    keyName = `a ${adjective} ${material} key`;
  }

  return keyName.charAt(0).toUpperCase() + keyName.slice(1);
};

export const getItemDisplayName = (itemKey, items) => {
  const itemData = items[itemKey] || {};
  return itemData.name || itemData.purpose || itemKey;
};
