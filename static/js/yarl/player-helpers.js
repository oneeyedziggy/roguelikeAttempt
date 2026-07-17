import { alphabet, floorPointProps } from './constants.js';
import { getNextInventoryKeyToUse, formatItemList } from './item-helpers.js';
import { applyPlayerRegen } from './combat.js';

export const createPlayer = ({
  items,
  charMap,
  pushItemToFloorPoint,
  setCurrentMenuAction,
  setCurrentMenuOptions,
}) => {
  const clearMenu = () => {
    setCurrentMenuAction(undefined);
    setCurrentMenuOptions(undefined);
  };

  const player = {
    x: 0,
    y: 0,
    type: 'player',
    regen: 0.34,
    regenBuffer: 0,
    inventory: {
      getLetters: () => {
        const letters = [];
        for (const category in player.inventory.items) {
          const playerItems = player.inventory.items[category];
          for (let i = 0; i < items.length; i++) {
            letters.push(playerItems[i].letter);
          }
        }
        return letters;
      },
      items: {},
      has: (item) => {
        if (player.inventory.items[item.category]) {
          const { letter, quantity, ...bareItem } = item;
          const stringifiedItem = JSON.stringify(bareItem);
          const stringifiedList = player.inventory.items[item.category].map(
            (innerItem) => {
              const { letter, quantity, ...bareInnerItem } = innerItem;
              return JSON.stringify(bareInnerItem);
            },
          );
          return stringifiedList.indexOf(stringifiedItem);
        }
        return false;
      },
      add: (itemKey) => {
        const playerOwnedMatchingItem = player.inventory.items[itemKey];
        if (playerOwnedMatchingItem) {
          playerOwnedMatchingItem.quantity++;
        } else {
          const nextLetter = getNextInventoryKeyToUse(
            player.inventory.getLetters(),
            alphabet,
          );
          player.inventory.items[itemKey] = {
            letter: nextLetter,
            quantity: 1,
          };
        }
      },
      remove: (itemKey) => {
        if (player.inventory.items[itemKey]?.quantity > 1) {
          player.inventory.items[itemKey].quantity--;
        } else {
          delete player.inventory.items[itemKey];
        }
      },
      open: () => {
        const inventoryArray = [];
        Object.entries(player.inventory.items).forEach((item) => {
          for (let i = 0; i < item[1].quantity; i++) {
            inventoryArray.push({ key: item[0] });
          }
        });

        const formattedItemList = formatItemList(
          inventoryArray,
          items,
          alphabet,
        );
        console.log(formattedItemList.textList);

        setCurrentMenuOptions(formattedItemList.dataList);
        setCurrentMenuAction((key) => {
          const selectedMenuOption = formattedItemList.dataList[key];
          if (selectedMenuOption) {
            const newMenuOptions = {
              d: 'drop',
              u: 'use',
              e: 'equip',
              i: 'inspect',
              t: 'throw',
            };
            let prompt = '';
            for (const option in newMenuOptions) {
              prompt += `${option}.) ${newMenuOptions[option]}\n`;
            }
            console.log(prompt);

            setCurrentMenuAction((nextKey) => {
              switch (nextKey) {
                case 'd':
                  player.inventory.remove(selectedMenuOption.itemKey);
                  console.log(
                    `Dropping ${selectedMenuOption.itemKey} to floor point ( ${player.x}, ${player.y})`,
                  );
                  pushItemToFloorPoint(player.x, player.y, {
                    key: selectedMenuOption.itemKey,
                    ...charMap[items[selectedMenuOption.itemKey].category],
                  });
                  clearMenu();
                  break;
                case 'e':
                  break;
                case 'i':
                  break;
                case 't':
                  break;
                case 'Escape':
                  console.log(
                    'You decide against doing anything with this item.',
                  );
                  clearMenu();
                  break;
                default:
                  console.log('Please make a valid selection');
                  break;
              }
            });
          } else if (key === 'Escape') {
            console.log('You decide against doing anything with these items.');
            clearMenu();
          } else {
            console.log('Please make a valid selection');
          }
        });
      },
    },
  };

  return player;
};

export const updatePlayerPosition = ({
  player,
  x,
  y,
  map,
  getFloorPoint,
  charMap,
  setFloorPointProp,
  unsetFloorPointProp,
  render,
}) => {
  const currentFloorPoint = getFloorPoint(map, player.x, player.y);
  if (
    currentFloorPoint[floorPointProps.OCCUPANT]?.name === charMap.player.name
  ) {
    setFloorPointProp(x, y, currentFloorPoint.OCCUPANT);
    unsetFloorPointProp(player.x, player.y, floorPointProps.OCCUPANT);
    player.x = x;
    player.y = y;
  } else {
    console.warn("Tyler's not here, Tyler went away, Tyler's gone!");
  }
  render();
};

export const initPlayerPosition = ({
  player,
  toPoint,
  charMap,
  setFloorPointProp,
}) => {
  player.x = toPoint.x;
  player.y = toPoint.y;
  const detailedPlayerData = {
    ...charMap.player,
    hp: 100,
    maxHP: 100,
    regen: 0.34,
    regenBuffer: 0,
    speed: 10,
    getArmor() {
      return 1;
    },
    xp: 0,
    getAttack() {
      return 10;
    },
  };
  setFloorPointProp(player.x, player.y, detailedPlayerData);
};

export const administerPlayer = ({ player, map, getFloorPoint }) => {
  const playerEntity = getFloorPoint(map, player.x, player.y).OCCUPANT;
  applyPlayerRegen(playerEntity);
};
