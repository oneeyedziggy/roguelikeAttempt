# Code Improvements and Fixes

This document contains before/after snippets for fixing existing issues and suggesting improvements, both large and small.

## Critical Fixes

### 1. deepClone.html - Null Check Missing

**Issue**: `typeof null === "object"` in JavaScript, so the function will fail when cloning objects with null values.

**Before**:
```8:23:deepClone.html
const deepClone = ( obj ) => {
  if( typeof obj !== "object" ){
    return obj;
  } else {
    let newObj;
    if(obj.constructor.name === "Array"){
      newObj = [];
    } else {
      newObj = {}
    }
    for( key in obj ){
      newObj[key] = deepClone( obj[ key ] );
    }
    return newObj;
  }
}
```

**After**:
```javascript
const deepClone = ( obj ) => {
  if( obj === null || typeof obj !== "object" ){
    return obj;
  } else {
    let newObj;
    if(Array.isArray(obj)){
      newObj = [];
    } else {
      newObj = {}
    }
    for( let key in obj ){
      if(obj.hasOwnProperty(key)){
        newObj[key] = deepClone( obj[ key ] );
      }
    }
    return newObj;
  }
}
```

**Improvements**:
- Added null check
- Used `Array.isArray()` instead of `constructor.name` (more reliable)
- Added `let` to loop variable declaration
- Added `hasOwnProperty` check to avoid inherited properties

---

### 2. yarl.html - Typo in Code

**Issue**: Typo `imcludes` should be `includes` on line 521.

**Before**:
```520:522:yarl.html
      const nextReusedLetter = Array.from(alphabet).find( ( letter ) => {
        return !inventoryKeys.imcludes(letter)
      } );
```

**After**:
```javascript
      const nextReusedLetter = Array.from(alphabet).find( ( letter ) => {
        return !inventoryKeys.includes(letter)
      } );
```

---

### 3. yarl.html - Missing Null/Undefined Checks

**Issue**: `getFloorPoint` can return undefined but code doesn't handle it properly.

**Before**:
```204:211:yarl.html
  const getFloorPoint = ( x, y, floor = map.currentFloor ) => {
    const floorGrid = getFloorGrid( floor );
    if(!floorGrid[y] || !floorGrid[ y ][ x ]){
      console.warn('floorGrid point missing');
      debugger;
    }
    return floorGrid[ y ][ x ];
  }
```

**After**:
```javascript
  const getFloorPoint = ( x, y, floor = map.currentFloor ) => {
    const floorGrid = getFloorGrid( floor );
    if(!floorGrid[y] || !floorGrid[ y ][ x ]){
      console.warn('floorGrid point missing', {x, y, floor});
      return null; // or return [] to prevent errors downstream
    }
    return floorGrid[ y ][ x ];
  }
```

**Improvements**:
- Removed `debugger` statement (shouldn't be in production code)
- Return a safe default value instead of undefined
- Added more context to warning message

---

### 4. light.html - Inefficient Deep Cloning

**Issue**: Using `JSON.parse(JSON.stringify())` for deep cloning is inefficient and doesn't handle functions or circular references.

**Before**:
```168:169:light.html
  const illuminatePosition = ( x, y ) => {
    const newRoom = JSON.parse(JSON.stringify(room));
```

**After**:
```javascript
  const illuminatePosition = ( x, y ) => {
    // Use the deepClone function from deepClone.html, or create a more efficient version
    const newRoom = deepClone(room);
    // OR better: work with the original room and only clone what's necessary
    // const newRoom = room.map(row => [...row]); // shallow clone for 2D array
```

**Improvements**:
- More efficient cloning method
- Better performance for large grids

---

## Medium Improvements

### 5. yarl.html - Remove Debugger Statements

**Issue**: Multiple `debugger` statements left in production code.

**Before**:
```207:209:yarl.html
      console.warn('floorGrid point missing');
      debugger;
    }
```

**After**:
```javascript
      console.warn('floorGrid point missing', {x, y, floor, floorGrid});
      // Consider throwing an error or returning a safe default
    }
```

**Additional locations to fix**:
- Line 250: `debugger;` in `getRandPositionInRandRoom`
- Line 432: `debugger;` in `connectRoomToClosestAllowed`

---

### 6. light.html - Extract Magic Numbers to Constants

**Issue**: Magic numbers scattered throughout code make it hard to maintain.

**Before**:
```202:204:light.html
          if( slope >= 1 || slope <= -1 ){
          //   // good
            for( let stepTowards = 1; stepTowards < lightRadius-3; stepTowards++ ){ //Math.abs(rise)
```

**After**:
```javascript
  const STEEP_SLOPE_THRESHOLD = 1;
  const LIGHT_STEP_OFFSET = 3; // Offset to prevent edge artifacts
  
  // ... later in code ...
  if( slope >= STEEP_SLOPE_THRESHOLD || slope <= -STEEP_SLOPE_THRESHOLD ){
    for( let stepTowards = 1; stepTowards < lightRadius - LIGHT_STEP_OFFSET; stepTowards++ ){
```

---

### 7. yarl.html - Inefficient Array Operations

**Issue**: Using `map` when side effects are intended, and inefficient loops.

**Before**:
```297:306:yarl.html
  const getRoomCenterRelationToOtherRoomCentersAsc = (x, y) => {
    const result = {point: [x,y], dists: []};
    getFloorRoomCenters().map( ( roomCenter ) => {
      if(!(x === roomCenter.x && y === roomCenter.y ) ){
        const xdiff = roomCenter.x - x,
          ydiff = roomCenter.y - y,
          dist = Math.round( Math.sqrt( xdiff**2 + ydiff**2) );
        result.dists.push( { roomCenter, dist, xdir: Math.sign(xdiff), ydir: Math.sign(ydiff) } );  
      }
    });
```

**After**:
```javascript
  const getRoomCenterRelationToOtherRoomCentersAsc = (x, y) => {
    const result = {point: [x,y], dists: []};
    getFloorRoomCenters().forEach( ( roomCenter ) => {
      if(!(x === roomCenter.x && y === roomCenter.y ) ){
        const xdiff = roomCenter.x - x,
          ydiff = roomCenter.y - y,
          dist = Math.round( Math.sqrt( xdiff**2 + ydiff**2) );
        result.dists.push( { roomCenter, dist, xdir: Math.sign(xdiff), ydir: Math.sign(ydiff) } );  
      }
    });
```

**Improvements**:
- Use `forEach` instead of `map` when not returning a value
- More semantically correct

---

### 8. light.html - Remove Dead Code

**Issue**: Large blocks of commented-out code should be removed or moved to version control history.

**Before**:
```146:161:light.html
      /*
          const x = a + radiusOffset,
      negASquared = ( a**2 * -1 ),
      twoAX = ( 2 * a * x ),
      rSquared = (r)**2,
      yPrecursor = negASquared + // -a^2
          twoAX + // 2ax 
          rSquared - // r^2
          x//**2 // x
      y = b + Math.round(
        Math.sqrt( 
          //Math.abs( yPrecursor )
          yPrecursor
        ) * sign
      );
      */
```

**After**:
```javascript
      // Removed old implementation - see git history if needed
```

---

## Large Improvements

### 9. yarl.html - Refactor Room Generation Logic

**Issue**: Complex nested logic in `connectRoomToClosestAllowed` with potential infinite loops and unclear flow.

**Before**:
```429:484:yarl.html
  const connectRoomToClosestAllowed = ( originPoint, destPoint ) => {
    const { x: originX, y: originY } = originPoint;
    if(!destPoint){
      debugger;
    }
    let { roomCenter: { x: destX, y: destY } } = destPoint;

    let currX = originX,// + (destPoint.xdir * roomRadius), 
      currY = originY;// + (destPoint.ydir * roomRadius);
    // destX += (destPoint.xdir * roomRadius) * -1, 
    // destY += (destPoint.ydir * roomRadius) * -1;
    //TODO: shuffle the order of these randomly
    let xSteps = 0, ySteps = 0;
    while(currX !== destX && xSteps < width) {
      //if the position is in bounds (TODO: figure out why it wouldn't be and remove this)
      if(currY > 0 && currY < height && currX > 0 && currX < width){
        //and the block is empty or a wall (let paths carve through walls)
        if (getFloorPointTop( currX, currY )?.char === charMap.void.char || 
          getFloorPointTop( currX, currY )?.char === charMap.wall.char) {
            pushToFloorPoint( currX, currY, charMap.path );
            for(let wallX = currX - 1; wallX <= currX + 1; wallX++){
              for(let wallY = currY - 1; wallY <= currY + 1; wallY++){
                if( getFloorPointTop( wallX, wallY )?.char === charMap.void.char){
                  pushToFloorPoint( wallX, wallY, charMap.wall);
                }
              }
            }
        };
        currX += destPoint.xdir;
      }
      xSteps++;
    }
    if(xSteps === width){
      console.log('x needed too many steps', {originPoint, destPoint, currX, currY});
    }
    while(currY !== destY && ySteps < height) { 
      if(currY > 0 && currY < height && currX > 0 && currX < width){
        if (getFloorPointTop( currX, currY )?.char === charMap.void.char || 
        getFloorPointTop( currX, currY )?.char === charMap.wall.char) {
          pushToFloorPoint( currX, currY, charMap.path );
          for(let wallX = currX - 1; wallX <= currX + 1; wallX++){
            for(let wallY = currY - 1; wallY <= currY + 1; wallY++){
              if( getFloorPointTop( wallX, wallY )?.char === charMap.void.char){
                pushToFloorPoint( wallX, wallY, charMap.wall);
              }
            }
          }
        };
        currY += destPoint.ydir;
      }
      ySteps++;
    }
    if(ySteps === height){
      console.log('y needed too many steps', {originPoint, destPoint, currX, currY});
    }
  }
```

**After**:
```javascript
  const isInBounds = (x, y) => {
    return x >= 0 && x < width && y >= 0 && y < height;
  };

  const canCarvePath = (x, y) => {
    const topChar = getFloorPointTop(x, y)?.char;
    return topChar === charMap.void.char || topChar === charMap.wall.char;
  };

  const addWallsAroundPath = (x, y) => {
    for(let wallX = x - 1; wallX <= x + 1; wallX++){
      for(let wallY = y - 1; wallY <= y + 1; wallY++){
        if(isInBounds(wallX, wallY) && getFloorPointTop(wallX, wallY)?.char === charMap.void.char){
          pushToFloorPoint(wallX, wallY, charMap.wall);
        }
      }
    }
  };

  const carvePathSegment = (startX, startY, endX, endY, dirX, dirY, maxSteps) => {
    let currX = startX;
    let currY = startY;
    let steps = 0;
    
    while((currX !== endX || currY !== endY) && steps < maxSteps) {
      if(isInBounds(currX, currY) && canCarvePath(currX, currY)) {
        pushToFloorPoint(currX, currY, charMap.path);
        addWallsAroundPath(currX, currY);
      }
      
      if(currX !== endX) currX += dirX;
      if(currY !== endY) currY += dirY;
      steps++;
    }
    
    if(steps >= maxSteps) {
      console.warn('Path carving exceeded max steps', {startX, startY, endX, endY, currX, currY});
    }
    
    return {currX, currY};
  };

  const connectRoomToClosestAllowed = ( originPoint, destPoint ) => {
    if(!destPoint || !destPoint.roomCenter){
      console.error('Invalid destPoint', destPoint);
      return;
    }
    
    const { x: originX, y: originY } = originPoint;
    const { roomCenter: { x: destX, y: destY }, xdir, ydir } = destPoint;
    
    // Carve horizontal path first, then vertical
    const {currX, currY} = carvePathSegment(originX, originY, destX, originY, xdir, 0, width);
    carvePathSegment(currX, currY, destX, destY, 0, ydir, height);
  }
```

**Improvements**:
- Extracted helper functions for clarity
- Better error handling
- Removed code duplication
- More maintainable structure
- Proper bounds checking

---

### 10. light.html - Simplify Complex Illumination Logic

**Issue**: The `illuminatePosition` function is overly complex with nested loops and unclear logic.

**Before**:
```168:271:light.html
  const illuminatePosition = ( x, y ) => {
    const newRoom = JSON.parse(JSON.stringify(room));
    let shouldBreak = false;
    //for every point on the outer edge of the radius
    let rise, run, slope, xEdgeCoord, yEdgeCoord;
    let yPos, xPos;    
    //for each point along the horizontal? axis
    let totalIteerations = 0
    let edgePoints = [];
    // good
    for( let direction = 0; direction < 2; direction++ ){
      //my solution to just do this for -1 and 1 to both add, and remove the lightRadius from secondCoordEdge below
      for( let radiusModifier = -1; radiusModifier < 2; radiusModifier += 2 ){  
        for( let radiusOffset = lightRadius * -1; radiusOffset < lightRadius; radiusOffset++ ){
          // ... complex nested logic ...
        }
      }
    }
    return newRoom;
  };
```

**After**:
```javascript
  const illuminatePosition = ( x, y ) => {
    const newRoom = room.map(row => [...row]); // Shallow clone for 2D array
    
    // Use Bresenham's line algorithm or similar for ray casting
    const castRay = (startX, startY, endX, endY) => {
      const dx = Math.abs(endX - startX);
      const dy = Math.abs(endY - startY);
      const sx = startX < endX ? 1 : -1;
      const sy = startY < endY ? 1 : -1;
      let err = dx - dy;
      let x = startX;
      let y = startY;
      
      while(true) {
        if(!isInBounds(x, y)) break;
        if(newRoom[y][x] === wallChar) break;
        
        newRoom[y][x] = lightChar;
        
        if(x === endX && y === endY) break;
        
        const e2 = 2 * err;
        if(e2 > -dy) { err -= dy; x += sx; }
        if(e2 < dx) { err += dx; y += sy; }
      }
    };
    
    // Cast rays to all points on the circle perimeter
    for(let angle = 0; angle < 360; angle += 5) { // 5 degree increments
      const rad = angle * Math.PI / 180;
      const endX = Math.round(x + lightRadius * Math.cos(rad));
      const endY = Math.round(y + lightRadius * Math.sin(rad));
      castRay(x, y, endX, endY);
    }
    
    return newRoom;
  };
```

**Improvements**:
- Uses established algorithm (Bresenham's line) for ray casting
- More readable and maintainable
- Better performance
- Clearer intent

---

### 11. yarl.html - Improve Error Handling Throughout

**Issue**: Many functions lack proper error handling and validation.

**Before**:
```218:224:yarl.html
  const pushToFloorPoint = ( x, y, val, floor = map.currentFloor ) => {
    console.log( `pushing item of type ${typeof val} to floor point ( ${x}, ${y}, ${floor})`);
    const instancedItem = deepClone( val );
    //this deepClone causes instances of item to start to be able to differ from that in charMap
    console.log({who:'pushToFloorPoint', instancedItem});
    return getFloorPoint( x, y, floor ).push( instancedItem );
  }
```

**After**:
```javascript
  const pushToFloorPoint = ( x, y, val, floor = map.currentFloor ) => {
    if(val === null || val === undefined) {
      console.error('Cannot push null/undefined to floor point', {x, y, floor});
      return false;
    }
    
    const floorPoint = getFloorPoint(x, y, floor);
    if(!floorPoint) {
      console.error('Invalid floor point', {x, y, floor});
      return false;
    }
    
    const instancedItem = deepClone(val);
    floorPoint.push(instancedItem);
    return true;
  }
```

---

### 12. yarl.html - Extract Configuration Constants

**Issue**: Magic numbers and configuration values scattered throughout code.

**Before**:
```41:43:yarl.html
  const textArea = document.getElementById('coolStuff');
  const width = 140, height = 50;
  const roomCount = 10;
  const roomRadius = 5;
```

**After**:
```javascript
  // Configuration
  const CONFIG = {
    MAP: {
      width: 140,
      height: 50,
      roomCount: 10,
      roomRadius: 5,
      minSeedPointSpacing: 20,
      maxSteps: 100,
      edgeBuffer: 2
    },
    PLAYER: {
      startHealth: 100,
      startMana: 50
    }
  };
  
  const textArea = document.getElementById('coolStuff');
  const { width, height, roomCount, roomRadius } = CONFIG.MAP;
```

**Improvements**:
- Centralized configuration
- Easier to adjust game parameters
- Better organization

---

## Small Improvements

### 13. Consistent Code Style

**Issue**: Inconsistent spacing and formatting throughout files.

**Before**:
```23:28:light.html
  for( let y = 0; y <= height; y++){
    room[y] = [];
    for( let x = 0; x <= width; x++){
      room[y][x] = room[y][x] || emptyChar;
    }
  }
```

**After**:
```javascript
  for (let y = 0; y <= height; y++) {
    room[y] = [];
    for (let x = 0; x <= width; x++) {
      room[y][x] = room[y][x] || emptyChar;
    }
  }
```

**Improvements**:
- Consistent spacing around parentheses
- More readable

---

### 14. Remove Unused Variables

**Issue**: Variables declared but never used.

**Before**:
```172:176:light.html
    let rise, run, slope, xEdgeCoord, yEdgeCoord;
    let yPos, xPos;    
    //for each point along the horizontal? axis
    let totalIteerations = 0
    let edgePoints = [];
```

**After**:
```javascript
    // Remove unused variables or use them if needed
    // let rise, run, slope, xEdgeCoord, yEdgeCoord; // Only declare when needed
    // let totalIterations = 0; // Fixed typo, but remove if unused
    // let edgePoints = []; // Remove if not used
```

---

### 15. Fix Variable Name Typo

**Issue**: Typo in variable name `totalIteerations` should be `totalIterations`.

**Before**:
```175:175:light.html
    let totalIteerations = 0
```

**After**:
```javascript
    let totalIterations = 0;
```

---

## Summary

### Priority Fixes:
1. Fix null handling in `deepClone`
2. Fix typo `imcludes` → `includes`
3. Remove `debugger` statements
4. Add proper error handling

### Performance Improvements:
1. Replace `JSON.parse(JSON.stringify())` with efficient cloning
2. Use `forEach` instead of `map` for side effects
3. Optimize room generation algorithms

### Code Quality:
1. Extract magic numbers to constants
2. Remove dead/commented code
3. Improve function organization and naming
4. Add consistent error handling
5. Fix code style inconsistencies

### Large Refactors:
1. Refactor `connectRoomToClosestAllowed` for clarity
2. Simplify `illuminatePosition` with better algorithms
3. Centralize configuration management

