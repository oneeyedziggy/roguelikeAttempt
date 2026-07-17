import { floorPointProps } from './constants.js';

export const createCharMap = ({ moveFloors }) => {
  return {
    player: {
      char: '@',
      name: 'player',
      type: floorPointProps.OCCUPANT,
      blocksMovement: true,
      blocksLight: false,
      isCoverable: false,
      speed: 10,
      bonk: () => {
        console.log('you bonk a into someone familiar');
      },
    },
    plainFloor: {
      char: '.',
      name: 'plainFloor',
      type: floorPointProps.TERRAIN,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    path: {
      char: 'X',
      name: 'path',
      type: floorPointProps.TERRAIN,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    stairsDown: {
      char: '>',
      name: 'stairsDown',
      type: floorPointProps.TERRAIN,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: false,
      action: () => moveFloors(1),
    },
    stairsUp: {
      char: '<',
      name: 'stairsUp',
      type: floorPointProps.TERRAIN,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: false,
      action: () => moveFloors(-1),
    },
    wall: {
      char: '█',
      name: 'wall',
      type: floorPointProps.FIXTURE,
      blocksMovement: true,
      blocksLight: true,
      isCoverable: false,
      bonk: () => {
        console.log('you bonk a wall');
      },
    },
    potion: {
      char: '&',
      name: 'potion',
      type: floorPointProps.INVENTORY,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    weapon: {
      char: '†',
      name: 'weapon',
      type: floorPointProps.INVENTORY,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    key: {
      char: '~',
      name: 'key',
      type: floorPointProps.INVENTORY,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
      keyId: null,
    },
    splinteredWood: {
      char: '"',
      name: 'splinteredWood',
      type: floorPointProps.INVENTORY,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: true,
    },
    lockedDoor: {
      char: '+',
      name: 'lockedDoor',
      type: floorPointProps.FIXTURE,
      blocksMovement: true,
      blocksLight: true,
      isCoverable: false,
      locked: true,
      hp: 300,
      maxHP: 300,
      encouragementStage: 0,
      keyId: null,
      keyName: null,
      bonk() {
        const keyName = this.keyName || 'a key';
        console.log(`The door is locked. You need ${keyName}.`);
      },
      unlock(keyId) {
        if (this.keyId !== keyId) {
          return false;
        }
        this.locked = false;
        console.log(`Unlocked ${this.keyName || 'a locked door'}.`);
        return true;
      },
    },
    closedDoor: {
      char: '+',
      name: 'closedDoor',
      type: floorPointProps.FIXTURE,
      blocksMovement: true,
      blocksLight: true,
      isCoverable: false,
      locked: false,
      bonk() {
        console.log('You nudge the unlocked door open.');
      },
    },
    openDoor: {
      char: '/',
      name: 'openDoor',
      type: floorPointProps.FIXTURE,
      blocksMovement: false,
      blocksLight: false,
      isCoverable: false,
      bonk() {
        console.log('The door swings freely.');
      },
    },
    monster: {
      char: 'M',
      name: 'monster',
      type: floorPointProps.OCCUPANT,
      blocksMovement: true,
      blocksLight: false,
      isCoverable: false,
      speed: 5,
      combatBuffer: 0,
      combatPrimed: false,
      getAttack() {
        return Math.floor(Math.random() * 7) + 2;
      },
      bonk: () => {
        console.log('You bonk a monster');
      },
    },
    void: {
      char: ' ',
      name: 'void',
      type: floorPointProps.TERRAIN,
      blocksMovement: true,
      blocksLight: false,
      isCoverable: false,
      bonk: () => {
        console.log(
          'You bonk into the nothingness, and the nothingness bonks back into you!',
        );
      },
    },
  };
};

export const createReverseCharmap = (charMap) => {
  const reverseCharmap = {};
  for (const charMapping in charMap) {
    reverseCharmap[charMap[charMapping].char] = charMapping;
  }
  return reverseCharmap;
};

export const getMonsterDetails = (charMap) => {
  return {
    [charMap.monster.char]: {
      variants: {},
    },
  };
};
