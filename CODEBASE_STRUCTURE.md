# Codebase Structure and Function Documentation

This document provides an overview of the codebase organization, function descriptions, and how functions relate to each other.

## Project Overview

This is a roguelike game project consisting of three HTML files, each serving different purposes:

1. **deepClone.html** - Utility function for deep cloning objects
2. **light.html** - Lighting/illumination system prototype
3. **yarl.html** - Main roguelike game implementation (Yet Another Roguelike)

---

## File-by-File Organization

### 1. deepClone.html

**Purpose**: Simple test/demo file for deep cloning functionality.

**Structure**:
- Single utility function
- Test code demonstrating the function

**Functions**:

#### `deepClone(obj)`
- **Location**: Lines 8-23
- **Purpose**: Recursively clones objects and arrays
- **Parameters**: 
  - `obj` - Object or array to clone
- **Returns**: Deep copy of the input object
- **Limitations**: Only handles primitives, arrays, and plain objects (no Sets, Maps, Symbols, etc.)
- **Dependencies**: None
- **Called by**: Test code in the same file

---

### 2. light.html

**Purpose**: Prototype for a lighting/illumination system with player movement.

**Structure**:
- Constants and configuration
- Room initialization
- Lighting calculation functions
- Rendering functions
- Player movement
- Event handlers

**Functions**:

#### `isInBounds(x, y)`
- **Location**: Lines 129-131
- **Purpose**: Checks if coordinates are within the room boundaries
- **Parameters**: 
  - `x` - X coordinate
  - `y` - Y coordinate
- **Returns**: Boolean indicating if coordinates are valid
- **Called by**: `illuminatePosition()`

#### `getPointOnCircleAroundCenterAtRadius(a, b, r, sign, radiusOffset)`
- **Location**: Lines 133-166
- **Purpose**: Calculates a point on a circle around a center point at a given radius
- **Parameters**:
  - `a` - Center X coordinate
  - `b` - Center Y coordinate
  - `r` - Radius
  - `sign` - Sign modifier for Y calculation
  - `radiusOffset` - Offset from center
- **Returns**: Object with `{x, y}` coordinates
- **Called by**: `illuminatePosition()`

#### `illuminatePosition(x, y)`
- **Location**: Lines 168-271
- **Purpose**: Calculates which tiles should be illuminated based on player position and light radius
- **Parameters**:
  - `x` - Player X coordinate
  - `y` - Player Y coordinate
- **Returns**: New room array with lighting applied
- **Dependencies**: 
  - `getPointOnCircleAroundCenterAtRadius()`
  - `isInBounds()`
- **Called by**: `movePlayer()`

#### `render(roomState)`
- **Location**: Lines 273-277
- **Purpose**: Renders the room state to the textarea element
- **Parameters**:
  - `roomState` - 2D array representing the room
- **Returns**: None (side effect: updates DOM)
- **Called by**: `movePlayer()`

#### `movePlayer(x, y)`
- **Location**: Lines 279-287
- **Purpose**: Moves the player and updates lighting/rendering
- **Parameters**:
  - `x` - X offset for movement
  - `y` - Y offset for movement
- **Returns**: None
- **Dependencies**:
  - `illuminatePosition()`
  - `render()`
- **Called by**: `keydownHandler()`

#### `keydownHandler(event)`
- **Location**: Lines 292-337
- **Purpose**: Handles keyboard input for player movement
- **Parameters**:
  - `event` - Keyboard event object
- **Returns**: None
- **Dependencies**: `movePlayer()`
- **Called by**: Browser (event listener)

**Data Structures**:
- `room` - 2D array (height x width) representing the game map
- `player` - Object with `{x, y}` coordinates

---

### 3. yarl.html

**Purpose**: Main roguelike game implementation with procedural dungeon generation, inventory system, and multi-floor support.

**Structure**:
- IIFE wrapper (Immediately Invoked Function Expression)
- Configuration constants
- Data structures (charMap, items, map)
- Floor management functions
- Room generation functions
- Pathfinding/connection functions
- Player management functions
- Inventory system
- Rendering functions
- Event handlers

**Functions by Category**:

#### Utility Functions

##### `deepClone(obj)`
- **Location**: Lines 23-38
- **Purpose**: Recursively clones objects (same as deepClone.html)
- **Called by**: `pushToFloorPoint()`

##### `hashItem(item)`
- **Location**: Lines 806-808
- **Purpose**: Creates a unique hash key for an item based on its properties
- **Parameters**: Item object
- **Returns**: String hash
- **Called by**: `addRandomItems()`

##### `average(arr)`
- **Location**: Lines 319-321
- **Purpose**: Calculates average of array values
- **Status**: Defined but appears unused

#### Floor Management Functions

##### `getDefaultFloorValue()`
- **Location**: Lines 157-162
- **Purpose**: Returns default floor structure
- **Returns**: `{grid: [], roomCenters: []}`
- **Called by**: `initRoomData()`

##### `getFloor(floor)`
- **Location**: Lines 195-197
- **Purpose**: Gets floor data for specified floor number
- **Parameters**: `floor` - Floor number (defaults to current)
- **Returns**: Floor object
- **Called by**: Multiple functions

##### `setFloor(val, floor)`
- **Location**: Lines 198-200
- **Purpose**: Sets floor data
- **Called by**: `initRoomData()`

##### `getFloorGrid(floor)`
- **Location**: Lines 201-203
- **Purpose**: Gets the grid array for a floor
- **Called by**: `getFloorPoint()`, `getRoomDataTopLayer()`

##### `getFloorRoomCenters(floor)`
- **Location**: Lines 184-186
- **Purpose**: Gets array of room center coordinates for a floor
- **Called by**: Many room generation functions

##### `setFloorRoomCenters(value, floor)`
- **Location**: Lines 191-193
- **Purpose**: Sets room centers for a floor
- **Called by**: `setNewRoomCenters()`

##### `getFloorLastRoomCenter(floor)`
- **Location**: Lines 187-190
- **Purpose**: Gets the last room center (for stairs placement)
- **Called by**: `addDownStairs()`, `moveFloors()`

##### `moveFloors(direction)`
- **Location**: Lines 164-182
- **Purpose**: Moves player between floors
- **Parameters**: `direction` - 1 for down, -1 for up
- **Dependencies**:
  - `getFloorPointTop()`
  - `popFromFloorPoint()`
  - `getFloor()`
  - `initAndDraw()`
  - `initPlayerPosition()`
  - `getFloorRoomCenters()`
  - `getFloorLastRoomCenter()`
- **Called by**: Stair actions in charMap

#### Floor Point Access Functions

##### `getFloorPoint(x, y, floor)`
- **Location**: Lines 204-211
- **Purpose**: Gets the array of items at a specific floor point
- **Returns**: Array of items at that location
- **Called by**: `getFloorPointTop()`, `pushToFloorPoint()`, `popFromFloorPoint()`, `takeFromFloorPoint()`

##### `getFloorPointTop(x, y, floor)`
- **Location**: Lines 213-216
- **Purpose**: Gets the topmost item at a floor point
- **Returns**: Item object (last in array)
- **Dependencies**: `getFloorPoint()`
- **Called by**: Many functions checking what's at a location

##### `pushToFloorPoint(x, y, val, floor)`
- **Location**: Lines 218-224
- **Purpose**: Adds an item to a floor point
- **Dependencies**: `deepClone()`, `getFloorPoint()`
- **Called by**: Many functions placing items on the map

##### `popFromFloorPoint(x, y, floor)`
- **Location**: Lines 226-228
- **Purpose**: Removes topmost item from a floor point
- **Dependencies**: `getFloorPoint()`
- **Called by**: `moveFloors()`, `updatePlayerPosition()`

##### `takeFromFloorPoint(x, y, itemKey)`
- **Location**: Lines 230-240
- **Purpose**: Removes a specific item by key from a floor point
- **Dependencies**: `getFloorPoint()`
- **Called by**: `getItemsFromFloor()`

#### Room Generation Functions

##### `initRoomData()`
- **Location**: Lines 285-294
- **Purpose**: Initializes empty floor grid structure
- **Dependencies**: `setFloor()`, `getDefaultFloorValue()`, `getFloorGrid()`
- **Called by**: `initAndDraw()`

##### `getRoomCenterRelationToOtherRoomCentersAsc(x, y)`
- **Location**: Lines 297-311
- **Purpose**: Calculates distances from a point to all other room centers, sorted ascending
- **Returns**: Object with `{point, dists[]}` where dists contains `{roomCenter, dist, xdir, ydir}`
- **Dependencies**: `getFloorRoomCenters()`
- **Called by**: `getRandomValidRoomCenter()`, `getNearestPointAllowed()`

##### `getAllRoomCentersRelationToOtherRoomCenters()`
- **Location**: Lines 313-317
- **Purpose**: Gets relations for all room centers
- **Status**: Defined but appears unused

##### `getRandomValidRoomCenter()`
- **Location**: Lines 324-354
- **Purpose**: Generates a random room center that meets spacing requirements
- **Returns**: `{x, y}` coordinates
- **Dependencies**: 
  - `getFloorRoomCenters()`
  - `getRoomCenterRelationToOtherRoomCentersAsc()`
- **Called by**: `setNewRoomCenters()`

##### `setNewRoomCenters(count)`
- **Location**: Lines 356-362
- **Purpose**: Generates all room centers for a floor
- **Dependencies**: `setFloorRoomCenters()`, `getFloorRoomCenters()`, `getRandomValidRoomCenter()`
- **Called by**: `initAndDraw()`

##### `setRoomData()`
- **Location**: Lines 377-398
- **Purpose**: Creates rooms (walls and floors) around room centers
- **Dependencies**: `getFloorRoomCenters()`, `pushToFloorPoint()`
- **Called by**: `initAndDraw()`

##### `isPointObjInPointArr(point, pointArr)`
- **Location**: Lines 401-409
- **Purpose**: Checks if a point exists in an array of points
- **Called by**: `getNearestPointAllowed()`

##### `getNearestPointAllowed(originPoint, disallowed)`
- **Location**: Lines 411-427
- **Purpose**: Finds nearest room center that's not in the disallowed list
- **Dependencies**: 
  - `getRoomCenterRelationToOtherRoomCentersAsc()`
  - `isPointObjInPointArr()`
- **Called by**: `connectRooms()`

##### `connectRoomToClosestAllowed(originPoint, destPoint)`
- **Location**: Lines 429-484
- **Purpose**: Creates a path (corridor) between two room centers
- **Dependencies**: 
  - `getFloorPointTop()`
  - `pushToFloorPoint()`
- **Called by**: `connectRooms()`

##### `connectRooms()`
- **Location**: Lines 488-497
- **Purpose**: Connects all rooms using minimum spanning tree approach
- **Dependencies**: 
  - `getFloorRoomCenters()`
  - `getNearestPointAllowed()`
  - `connectRoomToClosestAllowed()`
- **Called by**: `initAndDraw()`

##### `getRandPositionInRandRoom(floor)`
- **Location**: Lines 244-272
- **Purpose**: Gets a random position within a random room
- **Dependencies**: 
  - `getFloorRoomCenters()`
  - `getFloorPointTop()`
- **Called by**: (Currently commented out in `addRandomItems()`)

#### Rendering Functions

##### `getRoomDataTopLayer()`
- **Location**: Lines 277-283
- **Purpose**: Gets the topmost layer of all floor points for rendering
- **Dependencies**: `getFloorGrid()`
- **Called by**: `render()`

##### `render()`
- **Location**: Lines 364-375
- **Purpose**: Renders the current floor to the textarea
- **Dependencies**: `getRoomDataTopLayer()`
- **Called by**: `updatePlayerPosition()`, `initAndDraw()`

#### Player Functions

##### `updatePlayerPosition(x, y)`
- **Location**: Lines 770-779
- **Purpose**: Updates player position on the map
- **Dependencies**: 
  - `getFloorPointTop()`
  - `popFromFloorPoint()`
  - `pushToFloorPoint()`
  - `render()`
- **Called by**: `drawPlayer()`, `movePlayer()`

##### `drawPlayer()`
- **Location**: Lines 781-783
- **Purpose**: Draws player at current position
- **Dependencies**: `updatePlayerPosition()`
- **Called by**: `initPlayerPosition()`

##### `initPlayerPosition(toPoint)`
- **Location**: Lines 785-789
- **Purpose**: Sets initial player position
- **Dependencies**: `drawPlayer()`
- **Called by**: `moveFloors()`, `initAndDraw()`

##### `movePlayer(xOffset, yOffset)`
- **Location**: Lines 865-881
- **Purpose**: Handles player movement with collision detection
- **Dependencies**: 
  - `getFloorPointTop()`
  - `updatePlayerPosition()`
- **Called by**: `keydownHandler()`

#### Stair Functions

##### `addDownStairs()`
- **Location**: Lines 791-796
- **Purpose**: Adds down stairs to the last room center
- **Dependencies**: 
  - `getFloorLastRoomCenter()`
  - `pushToFloorPoint()`
- **Called by**: `initAndDraw()`

##### `addUpStairs()`
- **Location**: Lines 798-804
- **Purpose**: Adds up stairs to the first room center (if not floor 1)
- **Dependencies**: 
  - `getFloorRoomCenters()`
  - `pushToFloorPoint()`
- **Called by**: `initAndDraw()`

#### Item Functions

##### `addRandomItems(count)`
- **Location**: Lines 811-841
- **Purpose**: Places random items on the map
- **Dependencies**: 
  - `hashItem()`
  - `pushToFloorPoint()`
- **Called by**: `initAndDraw()`

##### `getItemsFromFloor(recipient)`
- **Location**: Lines 883-926
- **Purpose**: Handles picking up items from current location
- **Dependencies**: 
  - `getFloorPoint()`
  - `formatItemList()`
  - `takeFromFloorPoint()`
  - `player.inventory.give()`
- **Called by**: `keydownHandler()`

#### Inventory Functions

##### `getNextInventoryKeyToUse()`
- **Location**: Lines 502-526
- **Purpose**: Determines next available letter for inventory item
- **Dependencies**: `player.inventory.getLetters()`
- **Called by**: `player.inventory.give()`

##### `formatItemList(itemList)`
- **Location**: Lines 528-581
- **Purpose**: Formats item list for display with categories and quantities
- **Returns**: `{textList, dataList}`
- **Called by**: `player.inventory.open()`, `getItemsFromFloor()`

##### `player.inventory.getLetters()`
- **Location**: Lines 595-604
- **Purpose**: Gets all letters currently used in inventory
- **Returns**: Array of letters
- **Called by**: `getNextInventoryKeyToUse()`

##### `player.inventory.has(item)`
- **Location**: Lines 606-653
- **Purpose**: Checks if player has a specific item
- **Returns**: Index if found, false otherwise
- **Called by**: `player.inventory.take()`

##### `player.inventory.give(itemKey)`
- **Location**: Lines 654-673
- **Purpose**: Adds item to inventory
- **Dependencies**: `getNextInventoryKeyToUse()`
- **Called by**: `getItemsFromFloor()`

##### `player.inventory.take(item)`
- **Location**: Lines 674-708
- **Purpose**: Removes item from inventory
- **Dependencies**: `player.inventory.has()`
- **Status**: Defined but usage unclear

##### `player.inventory.open()`
- **Location**: Lines 709-734
- **Purpose**: Opens and displays inventory
- **Dependencies**: `formatItemList()`
- **Called by**: `keydownHandler()`

#### Initialization Functions

##### `initAndDraw()`
- **Location**: Lines 843-853
- **Purpose**: Main initialization function - creates floor, rooms, connections, stairs, player, and items
- **Dependencies**: 
  - `initRoomData()`
  - `setNewRoomCenters()`
  - `setRoomData()`
  - `connectRooms()`
  - `addDownStairs()`
  - `addUpStairs()`
  - `initPlayerPosition()`
  - `addRandomItems()`
  - `render()`
- **Called by**: On page load, `moveFloors()`, button click handler

#### Event Handlers

##### `keydownHandler(event)`
- **Location**: Lines 928-997
- **Purpose**: Handles all keyboard input
- **Dependencies**: 
  - `movePlayer()`
  - `getItemsFromFloor()`
  - `player.inventory.open()`
- **Called by**: Browser (event listener)

**Data Structures**:

- `map` - Object containing `{currentFloor, floors[]}`
- `charMap` - Object defining all entity types and their properties
- `items` - Object mapping item keys to item data
- `player` - Object with `{x, y, type, inventory}`
- `currentMenuAction` - Function for menu interactions
- `currentMenuOptions` - Object with menu options

---

## Function Relationship Flowchart

```mermaid
graph TD
    Start([Page Load]) --> initAndDraw
    
    initAndDraw --> initRoomData
    initAndDraw --> setNewRoomCenters
    initAndDraw --> setRoomData
    initAndDraw --> connectRooms
    initAndDraw --> addDownStairs
    initAndDraw --> addUpStairs
    initAndDraw --> initPlayerPosition
    initAndDraw --> addRandomItems
    initAndDraw --> render
    
    initRoomData --> setFloor
    initRoomData --> getDefaultFloorValue
    initRoomData --> getFloorGrid
    
    setNewRoomCenters --> setFloorRoomCenters
    setNewRoomCenters --> getFloorRoomCenters
    setNewRoomCenters --> getRandomValidRoomCenter
    
    getRandomValidRoomCenter --> getFloorRoomCenters
    getRandomValidRoomCenter --> getRoomCenterRelationToOtherRoomCentersAsc
    
    setRoomData --> getFloorRoomCenters
    setRoomData --> pushToFloorPoint
    
    connectRooms --> getFloorRoomCenters
    connectRooms --> getNearestPointAllowed
    connectRooms --> connectRoomToClosestAllowed
    
    getNearestPointAllowed --> getRoomCenterRelationToOtherRoomCentersAsc
    getNearestPointAllowed --> isPointObjInPointArr
    
    connectRoomToClosestAllowed --> getFloorPointTop
    connectRoomToClosestAllowed --> pushToFloorPoint
    
    addDownStairs --> getFloorLastRoomCenter
    addDownStairs --> pushToFloorPoint
    
    addUpStairs --> getFloorRoomCenters
    addUpStairs --> pushToFloorPoint
    
    initPlayerPosition --> drawPlayer
    drawPlayer --> updatePlayerPosition
    
    updatePlayerPosition --> getFloorPointTop
    updatePlayerPosition --> popFromFloorPoint
    updatePlayerPosition --> pushToFloorPoint
    updatePlayerPosition --> render
    
    addRandomItems --> hashItem
    addRandomItems --> pushToFloorPoint
    
    render --> getRoomDataTopLayer
    getRoomDataTopLayer --> getFloorGrid
    
    pushToFloorPoint --> deepClone
    pushToFloorPoint --> getFloorPoint
    
    popFromFloorPoint --> getFloorPoint
    
    getFloorPoint --> getFloorGrid
    getFloorGrid --> getFloor
    
    getFloorPointTop --> getFloorPoint
    
    keydownHandler --> movePlayer
    keydownHandler --> getItemsFromFloor
    keydownHandler --> player.inventory.open
    
    movePlayer --> getFloorPointTop
    movePlayer --> updatePlayerPosition
    movePlayer --> moveFloors
    
    moveFloors --> getFloorPointTop
    moveFloors --> popFromFloorPoint
    moveFloors --> getFloor
    moveFloors --> initAndDraw
    moveFloors --> initPlayerPosition
    moveFloors --> getFloorRoomCenters
    moveFloors --> getFloorLastRoomCenter
    
    getItemsFromFloor --> getFloorPoint
    getItemsFromFloor --> formatItemList
    getItemsFromFloor --> takeFromFloorPoint
    getItemsFromFloor --> player.inventory.give
    
    takeFromFloorPoint --> getFloorPoint
    
    player.inventory.give --> getNextInventoryKeyToUse
    getNextInventoryKeyToUse --> player.inventory.getLetters
    
    player.inventory.open --> formatItemList
    
    formatItemList --> items
    
    style initAndDraw fill:#f9f,stroke:#333,stroke-width:4px
    style keydownHandler fill:#bbf,stroke:#333,stroke-width:2px
    style render fill:#bfb,stroke:#333,stroke-width:2px
    style movePlayer fill:#fbf,stroke:#333,stroke-width:2px
```

## Data Flow Summary

### Initialization Flow
1. `initAndDraw()` is called on page load
2. Floor structure is initialized (`initRoomData()`)
3. Room centers are generated (`setNewRoomCenters()`)
4. Rooms are created around centers (`setRoomData()`)
5. Rooms are connected with corridors (`connectRooms()`)
6. Stairs are added (`addDownStairs()`, `addUpStairs()`)
7. Player is positioned (`initPlayerPosition()`)
8. Items are placed (`addRandomItems()`)
9. Map is rendered (`render()`)

### Player Movement Flow
1. User presses key → `keydownHandler()`
2. `movePlayer()` is called with offset
3. `getFloorPointTop()` checks destination
4. If valid, `updatePlayerPosition()` is called
5. Old position is cleared (`popFromFloorPoint()`)
6. New position is set (`pushToFloorPoint()`)
7. Map is re-rendered (`render()`)

### Item Pickup Flow
1. User presses 'g' → `keydownHandler()`
2. `getItemsFromFloor()` is called
3. Items at location are identified
4. If single item: directly added to inventory
5. If multiple items: menu is shown, user selects
6. Selected item is added to inventory (`player.inventory.give()`)
7. Item is removed from floor (`takeFromFloorPoint()`)

### Floor Transition Flow
1. Player steps on stairs → `movePlayer()` detects stair character
2. Stair action is called → `moveFloors(direction)`
3. Player is removed from current floor (`popFromFloorPoint()`)
4. Floor number is updated
5. If new floor doesn't exist: `initAndDraw()` creates it
6. Player is positioned on new floor (`initPlayerPosition()`)

## Key Design Patterns

1. **Layered Map System**: Each floor point is an array, allowing multiple items/entities at the same location
2. **Character Map Pattern**: `charMap` defines all entity types with properties and behaviors
3. **Procedural Generation**: Rooms and connections are generated algorithmically
4. **Event-Driven Input**: Keyboard events drive game state changes
5. **IIFE Pattern**: Main game code is wrapped in IIFE to avoid global namespace pollution

## Module Dependencies

```
yarl.html (Main Game)
├── deepClone utility
├── Floor Management Module
│   ├── Floor Access Functions
│   └── Room Generation Functions
├── Player Management Module
│   ├── Movement Functions
│   └── Position Functions
├── Inventory System Module
│   ├── Item Management
│   └── Display Functions
├── Rendering Module
└── Event Handling Module
```

## Notes

- `light.html` is a separate prototype and not integrated into `yarl.html`
- `deepClone.html` is a standalone test file
- The main game (`yarl.html`) has its own `deepClone` implementation
- Many functions have TODO comments indicating planned improvements
- Some functions are defined but not currently used (e.g., `average()`, `getAllRoomCentersRelationToOtherRoomCenters()`)

