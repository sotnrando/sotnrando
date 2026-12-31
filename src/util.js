(function(self) {

  let constants
  let enemies
  let errors
  let extension
  let items
  let equipment
  let spells
  let subWeapons
  let relics
  let fs
  let crypto
  let goals  
  let trackByteM
  let options_array

  if (self) {
    constants = self.sotnRando.constants
    enemies = self.sotnRando.enemies
    errors = self.sotnRando.errors
    extension = self.sotnRando.extension
    items = self.sotnRando.items
    equipment = self.sotnRando.equipment
    spells = self.sotnRando.spells
    subWeapons = self.sotnRando.subWeapons
    relics = self.sotnRando.relics
    crypto = self.crypto
    goals = self.goals
    options_array = self.sotnRando.options_array
  } else {
    constants = require('./constants')
    enemies = require('./enemies')
    errors = require('./errors')
    extension = require('./extension')
    items = require('./items')
    equipment = require('./equipment')
    spells = require('./spells')
    subWeapons = require('./subweapons')
    relics = require('./relics')
    crypto = require('crypto').webcrypto
    fs = require('fs')
  }

  function sha256(input) {
    return crypto.subtle.digest('SHA-256', input).then(function(buf) {
      return bufToHex(new Uint8Array(buf))
    })
  }

  function assert(value, message) {
    if (!value) {
      message = message || 'Assertion failed: ' + value
      throw new errors.AssertionError(message)
    }
  }

  assert.equal = function equal(actual, expected, message) {
    if (actual !== expected) {
      message = message || 'Assertion failed: ' + actual + ' === ' + expected
      throw new errors.AssertionError(message)
    }
  }

  assert.notEqual = function equal(actual, expected, message) {
    if (actual === expected) {
      message = message || 'Assertion failed: ' + actual + ' !== ' + expected
      throw new errors.AssertionError(message)
    }
  }

  assert.oneOf = function equal(actual, expected, message) {
    if (expected.indexOf(actual) === -1) {
      message = message || 'Assertion failed: ' + actual + ' one of '
        + expected.join(', ')
      throw new errors.AssertionError(message)
    }
  }

  function roomCount(zone) {
    let layout = zone.readUInt32LE(0x10) - 0x80180000
    let rooms = 0
    while (zone[layout] !== 0x40) {
      rooms++
      layout += 8
    }
    return rooms
  }

  function shopItemType(item) {
    switch (item.type) {
    case constants.TYPE.HELMET:
      return 0x01
    case constants.TYPE.ARMOR:
      return 0x02
    case constants.TYPE.CLOAK:
      return 0x03
    case constants.TYPE.ACCESSORY:
      return 0x04
    }
    return 0x00
  }

  function shopTileFilter(tile) {
    return tile.shop
  }

  function dropTileFilter(tile) {
    return 'enemy' in tile || tile.librarian
  }

  function rewardTileFilter(tile) {
    return tile.reward
  }

  function candleTileFilter(tile) {
    return 'candle' in tile
  }

  function tankTileFilter(tile) {
    return tile.tank
  }

  function mapTileFilter(tile) {
    return !shopTileFilter(tile)
      && !tankTileFilter(tile)
      && !rewardTileFilter(tile)
      && !candleTileFilter(tile)
      && !dropTileFilter(tile)
  }

  function nonProgressionFilter(item) {
    return !item.progression
  }

  function tilesFilter(item) {
    return Array.isArray(item.tiles)
  }

  function itemTileFilter(tileFilter) {
    return function(item) {
      return item.tiles && item.tiles.some(tileFilter)
    }
  }

  function tileIdOffsetFilter(item) {
    return [
      constants.TYPE.WEAPON1,
      constants.TYPE.WEAPON2,
      constants.TYPE.SHIELD,
      constants.TYPE.HELMET,
      constants.TYPE.ARMOR,
      constants.TYPE.CLOAK,
      constants.TYPE.ACCESSORY,
      constants.TYPE.USABLE,
    ].indexOf(item.type) !== -1
  }

  function itemFromName(name, from) {
    from = from || items
    return from.filter(function(item) {
      return item.name === name
    })[0]
  }

  function convertToHexString(input) {
    const hexMapping = {
        '00': ' ', '01': '!', '02': '"', '03': '#',
        '04': '$', '05': '%', '06': '&', '07': "'",
        '08': '(', '09': ')', '0b': '+', '0c': ',',
        '0d': '-', '0e': '.', '0f': '/', '10': '0',
        '11': '1', '12': '2', '13': '3', '14': '4',
        '15': '5', '16': '6', '17': '7', '18': '8',
        '19': '9', '1a': ':', '1d': '=', '1f': '?',
        '21': 'A', '41': 'a', '22': 'B', '42': 'b',
        '23': 'C', '43': 'c', '24': 'D', '44': 'd',
        '25': 'E', '45': 'e', '26': 'F', '46': 'f',
        '27': 'G', '47': 'g', '28': 'H', '48': 'h',
        '29': 'I', '49': 'i', '2a': 'J', '4a': 'j',
        '2b': 'K', '4b': 'k', '2c': 'L', '4c': 'l',
        '2d': 'M', '4d': 'm', '2e': 'N', '4e': 'n',
        '2f': 'O', '4f': 'o', '30': 'P', '50': 'p',
        '31': 'Q', '51': 'q', '32': 'R', '52': 'r',
        '33': 'S', '53': 's', '34': 'T', '54': 't',
        '35': 'U', '55': 'u', '36': 'V', '56': 'v',
        '37': 'W', '57': 'w', '38': 'X', '58': 'x',
        '39': 'Y', '59': 'y', '3a': 'Z', '5a': 'z',
        '3b': '[', '3d': ']', '3f': '_', '5e': '~',
        '62': '┌', '63': '┘', '65': '•', 'e0': '←',
        'e1': '↖', 'e2': '↑', 'e3': '↗', 'e4': '→',
        'e5': '↘', 'e6': '↓', 'e7': '↙', 'f0': 'é', // é is the sword icon
        'f1': 'â', 'f2': 'ä', // â is the shield icon; ä is the armor icon
        'f6': 'à', 'f7': 'å', // à is the ring icon; å is the potion icon
        'ff': 'ÿ' // This is the label end character
    }

    let result = ''
    for (let i = 0; i < input.length; i++) {
      const char = input[i]
      const hexKey = Object.keys(hexMapping).find(function(key) {
        return hexMapping[key] === char
      })
      if (hexKey) {
        result += hexKey
      } else {
        // Keeps characters that aren't in the mapping unchanged
        result += char
      }
    }

    return '0x' + result
  }

  function isEven(n) {
    n = Number(n)
    return n === 0 || !!(n && !(n%2))
  }

  function findRequiredNumbers(total, numbers) {
    // This returns the numbers that compose a value. For example,
    // if the total is 12 and the possible numbers are 1, 2, 4 and 8,
    // it will return [8, 4]
    // Sort the numbers in descending order
    numbers.sort(function(a, b) {
      return b - a
    })

    // Initialize an array to store the result
    let result = []

    // Iterate through the sorted numbers
    for (let number of numbers) {
      if (total >= number) {
        // If the current number can be subtracted from the total,
        // add it to the result
        result.push(number)
        total -= number
      }
    }

    // Return the list of required numbers
    return result
  }

  function itemFromTileId(items, id) {
    return items.filter(function(item) {
      if (id > constants.tileIdOffset) {
        return item.id === (id - constants.tileIdOffset)
          && tileIdOffsetFilter(item)
      }
      return item.id === id
    })[0]
  }

  function itemSlots(item) {
    switch (item.type) {
    case constants.TYPE.WEAPON1:
    case constants.TYPE.WEAPON2:
    case constants.TYPE.SHIELD:
    case constants.TYPE.USABLE:
      return [
        constants.slots[constants.SLOT.LEFT_HAND],
        constants.slots[constants.SLOT.RIGHT_HAND],
      ]
    case constants.TYPE.HELMET:
      return [ constants.slots[constants.SLOT.HEAD] ]
    case constants.TYPE.ARMOR:
      return [ constants.slots[constants.SLOT.BODY] ]
    case constants.TYPE.CLOAK:
      return [ constants.slots[constants.SLOT.CLOAK] ]
    case constants.TYPE.ACCESSORY:
      return [
        constants.slots[constants.SLOT.OTHER],
        constants.slots[constants.SLOT.OTHER2],
      ]
      break
    }
  }

  function tileValue(item, tile) {
    if (!tile) {
      tile = {}
    }
    if (tile.noOffset) {
      return item.id
    }
    let id = ((tile.candle || 0x00) << 8) | item.id
    if (tile.shop) {
      // Apply offset for some item types in the shop menu.
      switch (item.type) {
      case constants.TYPE.HELMET:
      case constants.TYPE.ARMOR:
      case constants.TYPE.CLOAK:
      case constants.TYPE.ACCESSORY:
        id += constants.equipIdOffset
        break
      }
    } else if (tile.candle && item.id >= constants.tileIdOffset) {
      id += constants.tileIdOffset
    } else {
      // Apply tile offset for some tile items.
      switch (item.type) {
      case constants.TYPE.POWERUP:
      case constants.TYPE.HEART:
      case constants.TYPE.GOLD:
      case constants.TYPE.SUBWEAPON:
        break
      default:
        id += constants.tileIdOffset
        break
      }
    }
    return id
  }

  function replaceBossRelicWithItem(opts) {
    const boss = constants.zones[opts.boss]
    return function(data, relic, item, index) {
      let offset
      const id = item.id
      const zone = constants.zones[relic.entity.zones[0]]
      const slots = itemSlots(item)
      // Patch item table.
      offset = romOffset(zone, zone.items + 0x02 * index)
      data.writeShort(offset, id + constants.tileIdOffset)
      // Patch entities table.
      relic.entity.entities.forEach(function(addr) {
        if ('asItem' in relic) {
          if ('x' in relic.asItem) {
            offset = romOffset(zone, addr + 0x00)
            data.writeShort(offset, relic.asItem.x)
          }
          if ('y' in relic.asItem) {
            offset = romOffset(zone, addr + 0x02)
            data.writeShort(offset, relic.asItem.y)
          }
        }
        offset = romOffset(zone, addr + 0x04)
        data.writeShort(offset, 0x000c)
        offset = romOffset(zone, addr + 0x08)
        data.writeShort(offset, index)
      })
      // Patch instructions that load a relic.
      data.writeWord(
        relic.erase.instructions[0].addresses[0],
        relic.erase.instructions[0].instruction,
      )
      // Patch boss reward.
      data.writeShort(
        romOffset(boss, boss.rewards),
        id + constants.tileIdOffset,
      )
      // Entry point.
      offset = romOffset(zone, opts.entry)
      //                                          // j inj
      offset = data.writeWord(offset, 0x08060000 + (opts.inj >> 2))
      offset = data.writeWord(offset, 0x00041400) // sll v0, a0, 10
      // Zero tile function if item is equipped.
      offset = romOffset(zone, opts.inj)
      //                                          // ori t1, r0, id
      offset = data.writeWord(
        offset,
        0x34090000 + id + constants.equipIdOffset
      )
      slots.forEach(function(slot, index) {
        //                                          // lui t0, 0x8009
        offset = data.writeWord(offset, 0x3c080000 + (slot >>> 16))
        //                                          // lbu t0, slot (t0)
        offset = data.writeWord(offset, 0x91080000 + (slot & 0xffff))
        offset = data.writeWord(offset, 0x00000000) // nop
        const next = 5 + 5 * (slots.length - index - 1)
        //                                          // beq t0, t1, pc + next
        offset = data.writeWord(offset, 0x11090000 + next)
        offset = data.writeWord(offset, 0x00000000) // nop
      })
      // Inventory check.
      offset = data.writeWord(offset, 0x3c088009) // lui t0, 0x8009
      //                                          // lbu t0, 0x798a + id (v0)
      offset = data.writeWord(
        offset,
        0x91080000 + id + constants.equipmentInvIdOffset,
      )
      offset = data.writeWord(offset, 0x00000000) // nop
      offset = data.writeWord(offset, 0x11000004) // beq t0, r0, pc + 0x14
      offset = data.writeWord(offset, 0x3409000f) // ori t1, r0, 0x000f
      offset = data.writeWord(offset, 0x3c088018) // lui t0, 0x8018
      relic.entity.entities.forEach(function(addr) {
        //                                        // sh t1, entity + 4 (t0)
        offset = data.writeWord(offset, 0xa5090000 + addr + 0x04)
      })
      // Return.
      offset = data.writeWord(offset, 0x03e00008) // jr ra
      offset = data.writeWord(offset, 0x00000000) // nop
    }
  }

  function getRooms(zone) {
    // Get room count.
    const rooms = roomCount(zone)
    const layouts = zone.readUInt32LE(0x20) - 0x80180000
    const room = zone.readUInt32LE(0x10) - 0x80180000
    const ids = []
    for (let i = 0; i < rooms; i++) {
      const gfxId = zone[room + 0x8 * i + 0x5]
      if (gfxId == 0xff) {
        // Parsing the tiles layout data doesn't work for loading zone like
        // the other rooms, so they must be skipped.
        ids.push(undefined)
        continue
      }
      ids.push(zone[room + 0x8 * i + 0x4])
    }
    return ids.map(function(id) {
      if (id !== undefined) {
        // Get pointer to layout data.
        const offset = zone.readUInt32LE(layouts + 0x8 * id) - 0x80180000
        // Parse the layout data.
        const tiles  = zone.readUInt32LE(offset) - 0x80180000
        const defs   = zone.readUInt32LE(offset + 0x4) - 0x80180000
        const dims   = zone.readUInt32LE(offset + 0x8) & 0xffffff
        const endy   = dims >> 18
        const endx   = (dims >> 12) & 0x3f
        const starty = (dims >> 6) & 0x3f
        const startx = dims & 0x3f
        const width  = endx - startx + 1
        const height = endy - starty + 1
        const roomFlags = zone[offset + 0xa]
        const drawFlags = zone.readUInt16LE(offset + 0xd)
        return {
          offset: offset,
          id: id,
          tiles: tiles,
          defs: defs,
          x: startx,
          y: starty,
          width: width,
          height: height,
          roomFlags: roomFlags,
          drawFlags: drawFlags,
        }
      }
    })
  }

  function tileData(zone) {
    return getRooms(zone).map(function(room) {
      if (room !== undefined) {
        const map = Array(16 * room.height)
        for (let y = 0; y < 16 * room.height; y++) {
          map[y] = Array(16 * room.width)
          for (let x = 0; x < 16 * room.width; x++) {
            const index = zone.readUInt16LE(
              room.tiles + 0x2 * (16 * room.width * y + x)
            )
            if (index) {
              map[y][x] = zone.readUInt32LE(room.defs + 0x20 * index)
            } else {
              map[y][x] = 0
            }
          }
        }
        return map
      }
    })
  }

  function entityData(zone) {
    // Get rooms.
    const rooms = getRooms(zone)
    // Get entity layout IDs.
    const room = zone.readUInt32LE(0x10) - 0x80180000
    const ids = []
    for (let i = 0; i < rooms.length; i++) {
      ids.push(zone[room + 0x4 + 0x8 * i + 0x3])
    }
    // Get pointers to sorted tile layout structures.
    const enter = zone.readUInt32LE(0x0c) - 0x80180000
    const offsets = [
      zone.readUInt16LE(enter + 0x1c),
      zone.readUInt16LE(enter + 0x28),
    ]
    // Get sorted lists.
    const entities = Array(rooms.length).fill(null).map(function() {
      return {}
    })
    offsets.forEach(function(offset) {
      for (let i = 0; i < rooms.length; i++) {
        const room = rooms[i]
        if (!room) {
          continue
        }
        const ptr = zone.readUInt32LE(offset + 4 * ids[i]) - 0x80180000
        let entitiy
        let count = 0
        while (true) {
          const p = ptr + 10 * count++
          entity = zone.slice(p, p + 10)
          const key = bufToHex(entity)
          const header = entity.readUInt32LE()
          if (header == 0xffffffff) {
            break
          } else if (header == 0xfffefffe) {
            continue
          }
          entities[i][key] = entities[i][key] || []
          entities[i][key].push(p)
        }
      }
    })
    return entities.map(function(room) {
      return Object.getOwnPropertyNames(room).map(function(key) {
        const bytes = key.match(/[0-9a-f]{2}/g).map(function(byte) {
          return parseInt(byte, 16)
        })
        return {
          data: Buffer.from(bytes),
          addresses: room[key],
        }
      })
    })
  }

  function romOffset(zone, address) {
    return zone.pos + address + Math.floor(address / 0x800) * 0x130
  }

  function bufToHex(buf) {
    return Array.from(buf).map(function(byte) {
      const hex = byte.toString(16)
      return ('0'.slice(0, hex.length % 2) + hex)
    }).join('')
  }

  function numToHex(num, width) {
    let sign = 1
    if (num < 0) {
      sign = -1
      num *= -1
    }
    if (width === undefined) {
      width = 2 * Math.ceil(num.toString(16).length / 2)
    }
    const zeros = Array(width).fill('0').join('')
    const hex = (zeros + num.toString(16)).slice(-width)
    return (sign < 0 ? '-' : '') + '0x' + hex
  }

  function checked(file, writes) {
    if (file) {
      this.file = file
    }
    this.writes = writes || {}
  }

  function checkAddressRange(address) {
    if (address < 0xffff || address > 0xffffffff || Number.isNaN(address)) {
      throw Error('bad address: ' + numToHex(address))
    }
  }

  function replaceTextAtIndex(oldStr, newStr, index) {
    oldStr.substring(0,index) + newStr + oldStr.substring(index + newStr.length)
  }

  function shuffle(rng, array) {
    for (let i = array.length - 1; i > 0; i--) {
      // Generate a random index from 0 to i
      // random based on rng from seed
      const randomIndex = Math.floor(rng() * (i + 1))
      // Swap the elements at i and randomIndex
      let tmp = array[i]
      array[i] = array[randomIndex]
      array[randomIndex] = tmp
    }
    return array
  }

  checked.prototype.writeChar = function writeChar(address, val) {
    checkAddressRange(address)
    if (this.file) {
      if (typeof(this.file) === 'object') {
        this.file[address] = val & 0xff
      } else {
        const buf = Buffer.from([val & 0xff])
        fs.writeSync(this.file, buf, 0, 1, address)
      }
    }
    this.writes[address] = {
      len: 1,
      val: val & 0xff,
    }
    // Step adddress. 
    address = address + 1
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  checked.prototype.writeShort = function writeShort(address, val) {
    checkAddressRange(address)
    const bytes = [
      val & 0xff,
      (val >>> 8) & 0xff,
    ]
    if (this.file) {
      if (typeof(this.file) === 'object') {
        for (let i = 0; i < 2; i++) {
          this.file[address + i] = bytes[i]
        }
      } else {
        const buf = Buffer.from(bytes)
        fs.writeSync(this.file, buf, 0, 2, address)
      }
    }
    for (let i = address; i < address + 2; i++) {
      delete this.writes[i]
    }
    this.writes[address] = {
      len: 2,
      val: val & 0xffff,
    }
    // Step adddress.
    address = address + 2
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  checked.prototype.writeWord = function writeShort(address, val) {
    checkAddressRange(address)
    const bytes = [
      val & 0xff,
      (val >>> 8) & 0xff,
      (val >>> 16) & 0xff,
      (val >>> 24) & 0xff,
    ]
    if (this.file) {
      if (typeof(this.file) === 'object') {
        for (let i = 0; i < 4; i++) {
          this.file[address + i] = bytes[i]
        }
      } else {
        const buf = Buffer.from(bytes)
        fs.writeSync(this.file, buf, 0, 4, address)
      }
    }
    for (let i = address; i < address + 4; i++) {
      delete this.writes[i]
    }
    this.writes[address] = {
      len: 4,
      val: val & 0xffffffff,
    }
    // Step adddress.
    address = address + 4
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = (Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  checked.prototype.writeLong = function writeLong(address, val) {
    checkAddressRange(address)
    const bytes = [
      val & 0xff,
      (val >>> 8) & 0xff,
      (val >>> 16) & 0xff,
      (val >>> 24) & 0xff,
      (val >>> 32) & 0xff,
      (val >>> 40) & 0xff,
      (val >>> 48) & 0xff,
      (val >>> 56) & 0xff,
    ]
    if (this.file) {
      if (typeof(this.file) === 'object') {
        for (let i = 0; i < 8; i++) {
          this.file[address + i] = bytes[i]
        }
      } else {
        const buf = Buffer.from(bytes)
        fs.writeSync(this.file, buf, 0, 8, address)
      }
    }
    for (let i = address; i < address + 8; i++) {
      delete this.writes[i]
    }
    this.writes[address] = {
      len: 8,
      val: val,
    }
    // Step adddress.
    address = address + 8
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  checked.prototype.writeString = function writeString(address, val) {
    checkAddressRange(address)
    if (this.file) {
      if (typeof(this.file) === 'object') {
        for (let i = 0; i < val.length; i++) {
          this.file[address + i] = val[i]
        }
      } else {
        const buf = Buffer.from(val)
        fs.writeSync(this.file, buf, 0, buf.length, address)
      }
    }
    for (let i = address; i < address + val.length; i++) {
      delete this.writes[i]
    }
    this.writes[address] = {
      len: val.length,
      val: val,
    }
    return address + val.length
  }

  checked.prototype.writeColor = function writeColor(address, rgba32Value) {
    checkAddressRange(address)
    const highColor15Value = rgba32ToHighColor15(rgba32Value)
    const bytes = [
      highColor15Value & 0xff,
      (highColor15Value >>> 8) & 0xff,
    ]
    if (this.file) {
      if (typeof(this.file) === 'object') {
        for (let i = 0; i < 2; i++) {
          this.file[address + i] = bytes[i]
        }
      } else {
        const buf = Buffer.from(bytes)
        fs.writeSync(this.file, buf, 0, 2, address)
      }
    }
    for (let i = address; i < address + 2; i++) {
      delete this.writes[i]
    }
    this.writes[address] = {
      len: 2,
      val: highColor15Value & 0xffff,
    }
    // Step adddress.
    address = address + 2
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  checked.prototype.apply = function apply(checked) {
    const self = this
    Object.getOwnPropertyNames(checked.writes).forEach(function(address) {
      if (Array.isArray(checked.writes[address].val)) {
        self.writeString(parseInt(address), checked.writes[address].val)
      } else {
        switch (checked.writes[address].len) {
        case 1:
          self.writeChar(parseInt(address), checked.writes[address].val)
          break
        case 2:
          self.writeShort(parseInt(address), checked.writes[address].val)
          break
        case 4:
          self.writeWord(parseInt(address), checked.writes[address].val)
          break
        case 8:
          self.writeLong(parseInt(address), checked.writes[address].val)
          break
        }
      }
    })
  }

  checked.prototype.toPatch = function toPatch(seed, preset, tournament) {
    const writes = this.writes
    let size = 60 // Header
    const addresses = Object.getOwnPropertyNames(writes)
    addresses.forEach(function(address) {
      size += 9 + writes[address].len
    })
    const patch = new Uint8Array(size)
    const magic = 'PPF30'
    let c = 0
    for (let i = 0; i < magic.length; i++) {
      patch[c++] = magic.charCodeAt(i)
    }
    patch[c++] = 0x02
    let description = ['SotN randomized: ', seed]
    if (preset || tournament) {
      const info = []
      if (preset) {
        info.push(preset)
      }
      if (tournament) {
        info.push('tournament')
      }
      description.push(' (', info.join(' '), ')')
    }
    description = description.join('').slice(0, 50)
    description += Array(50 - description.length).fill(' ').join('')
    for (let i = 0; i < description.length; i++) {
      patch[c++] = description.charCodeAt(i)
    }
    patch[c++] = 0x00
    patch[c++] = 0x00
    patch[c++] = 0x00
    patch[c++] = 0x00
    addresses.forEach(function(key) {
      address = parseInt(key)
      for (let i = 0; i < 8; i++) {
        patch[c++] = address & 0xff
        address >>>= 8
      }
      patch[c++] = writes[key].len
      let val = writes[key].val
      for (let i = 0; i < writes[key].len; i++) {
        if (Array.isArray(val)) {
          patch[c++] = val[i] & 0xff
        } else {
          patch[c++] = val & 0xff
          val >>>= 8
        }
      }
    })
    return patch
  }

  checked.prototype.sum = function sum() {
    const state = JSON.stringify(this.writes).split('').map(function(b) {
      return b.charCodeAt()
    })
    return sha256(new Uint8Array(state)).then(function(hex) {
      let zeros = 0
      while (hex.length > 3 && hex[zeros] === '0') {
        zeros++
      }
      return parseInt(hex.slice(zeros, zeros + 3), 16)
    })
  }

  function optionsFromString(randomize) {
    const options = {}
    let i = 0
    while (i < randomize.length) {
      let c = randomize[i++]
      let negate = false
      if (c === '~') {
        if (randomize.length === i) {
          throw new Error('Expected randomization argument to negate')
        }
        negate = true
        c = randomize[i++]
      }
      switch (c) {
      case 'p': { // start preset selection from args/options
        // Check for an argument.
        if (negate) {
          throw new Error('Cannot negate preset option')
        }
        if (randomize[i] !== ':') {
          throw new Error('Expected argument')
        }
        let arg
        let start
        // Parse the arg name.
        start = ++i
        while (i < randomize.length && randomize[i] !== ',') {
          i++
        }
        arg = randomize.slice(start, i)
        if (!arg.length) {
          throw new Error('Expected argument')
        }
        options.preset = arg
        if (randomize[i] === ',') {
          i++
        }
        break
      } // end preset selection from args/options
      case 'd': { // start drops selection from args/options
        if (negate) {
          options.enemyDrops = false
          break
        }
        let enemyDrops = options.enemyDrops || true
        // Check for an argument.
        if (randomize[i] === ':') {
          i++
          let args = 0
          while (i < randomize.length && randomize[i] !== ',') {
            let arg
            let start
            // Parse the arg name.
            start = i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            const block = arg[0] === '-'
            if (block) {
              arg = arg.slice(1)
            }
            if (!arg.length) {
              throw new Error('Expected argument')
            }
            const dashIndex = arg.lastIndexOf('-')
            let level
            if (dashIndex !== -1) {
              level = parseInt(arg.slice(dashIndex + 1))
              arg = arg.slice(0, dashIndex)
            }
            let enemyName
            if (arg === '*' || arg === constants.GLOBAL_DROP) {
              enemyName = arg
            } else {
              let enemy
              let matches
              if (arg.toLowerCase() === 'librarian') {
                enemy = {name: 'Librarian'}
                matches = []
              } else {
                const enemiesDrops = enemies.enemiesDrops
                matches = enemiesDrops.filter(function(enemy) {
                  let name = enemy.name.replace(/[^a-zA-Z0-9]/g, '')
                  name = name.toLowerCase()
                  return name === arg.toLowerCase()
                })
                if (matches.length > 1 && typeof(level) !== 'undefined') {
                  enemy = matches.filter(function(enemy) {
                    return enemy.level === level
                  })[0]
                } else {
                  enemy = matches[0]
                }
              }
              if (!enemy) {
                throw new Error('Unknown enemy: ' + arg)
              }
              enemyName = enemy.name.replace(/[^a-zA-Z0-9]/g, '')
              if (matches.length > 1 && matches[0] !== enemy) {
                enemyName += '-' + enemy.level
              }
            }
            if (typeof(enemyDrops) !== 'object') {
              enemyDrops = {}
            }
            if (randomize[i] === ':') {
              start = ++i
              while (i < randomize.length
                     && [',', ':'].indexOf(randomize[i]) === -1) {
                i++
              }
              arg = randomize.slice(start, i)
              if (block) {
                enemyDrops.blocked = enemyDrops.blocked || {}
                enemyDrops.blocked[enemyName] = arg.split('-').map(
                  function(arg)  {
                    const item = items.filter(function(item) {
                      let name = item.name.replace(/[^a-zA-Z0-9]/g, '')
                      name = name.toLowerCase()
                      return name === arg.toLowerCase()
                    })[0]
                    if (!item) {
                      throw new Error('Unknown item: ' + arg)
                    }
                    return item.name
                  }
                )
              } else {
                enemyDrops[enemyName] = []
                arg.split('-').forEach(function(arg, index)  {
                  if (enemyName !== constants.GLOBAL_DROP && index > 1) {
                    throw new Error('Too many drops for enemy: ' + enemy.name)
                  }
                  if (arg) {
                    const item = items.filter(function(item) {
                      let name = item.name.replace(/[^a-zA-Z0-9]/g, '')
                      name = name.toLowerCase()
                      return name === arg.toLowerCase()
                    })[0]
                    if (!item) {
                      throw new Error('Unknown item: ' + arg)
                    }
                    const itemName = item.name
                    enemyDrops[enemyName].push(itemName)
                  } else {
                    enemyDrops[enemyName].push('')
                  }
                })
              }
            }
            if (randomize[i] === ':') {
              i++
            }
            args++
          }
          if (randomize[i] === ',') {
            i++
          }
          if (!args) {
            throw new Error('Expected arguments')
          }
        } else if (typeof(enemyDrops) === 'undefined') {
          // Otherwise it's just turning on drop randomization.
          enemyDrops = true
        }
        if (typeof(enemyDrops) === 'object'
            && Object.getOwnPropertyNames(enemyDrops).length === 0) {
          enemyDrops = true
        }
        options.enemyDrops = enemyDrops
        break
      } // end drops selection from args/options
      case 'e': { // start equipment selection from args/options
        if (negate) {
          options.startingEquipment = false
          break
        }
        let startingEquipment = options.startingEquipment || true
        // Check for an argument.
        if (randomize[i] === ':') {
          i++
          let args = 0
          while (i < randomize.length && randomize[i] !== ',') {
            let arg
            let start
            // Parse the arg name.
            start = i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            const block = arg[0] === '-'
            if (block) {
              arg = arg.slice(1)
            }
            if (!arg.length) {
              throw new Error('Expected argument')
            }
            if (['r', 'l', 'h', 'b', 'c', 'o', 'a', 'x'].indexOf(arg) === -1) {
              throw new Error('Unknown equipment slot: ' + arg)
            }
            const slot = arg
            if (randomize[i] !== ':') {
              throw new Error('Expected argument')
            }
            start = ++i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            const itemNames = arg.split('-').map(function(name) {
              const item = items.filter(function(item) {
                let name = item.name.replace(/[^a-zA-Z0-9]/g, '')
                name = name.toLowerCase()
                return name === arg.toLowerCase()
              })[0]
              if (!item) {
                throw new Error('Unknown item: ' + arg)
              }
              let types
              switch (slot) {
              case 'r':
                types = [
                  constants.TYPE.WEAPON1,
                  constants.TYPE.WEAPON2,
                  constants.TYPE.SHIELD,
                  constants.TYPE.USABLE,
                ]
                if (types.indexOf(item.type) === -1) {
                  throw new Error('Cannot equip ' + item.name
                                  + ' in right hand')
                }
                if (startingEquipment.l
                    && item.type === constants.TYPE.WEAPON2) {
                  throw new Error('Cannot equip ' + item.name
                                  + ' and a two handed weapon')
                }
                break
              case 'l':
                types = [
                  constants.TYPE.WEAPON1,
                  constants.TYPE.SHIELD,
                  constants.TYPE.USABLE,
                ]
                if (types.indexOf(item.type) === -1) {
                  throw new Error('Cannot equip ' + item.name
                                  + ' in left hand')
                }
                if (startingEquipment.r
                    && startingEquipment.r.type === constants.TYPE.WEAPON2) {
                  throw new Error('Cannot equip ' + item.name
                                  + ' and a two handed weapon')
                }
                break
              case 'h':
                if (item.type !== constants.TYPE.HELMET) {
                  throw new Error('Cannot equip ' + item.name + ' on head')
                }
                break
              case 'b':
                if (item.type !== constants.TYPE.ARMOR) {
                  throw new Error('Cannot equip ' + item.name + ' on body')
                }
                break
              case 'c':
                if (item.type !== constants.TYPE.CLOAK) {
                  throw new Error('Cannot equip ' + item.name + ' as cloak')
                }
                break
              case 'o':
                if (item.type !== constants.TYPE.ACCESSORY) {
                  throw new Error('Cannot equip ' + item.name + ' as other')
                }
                break
              case 'a':
                if (item.type !== constants.TYPE.ARMOR) {
                  throw new Error('Cannot give ' + item.name + ' as armor')
                }
                break
              case 'x':
                if (item.type !== constants.TYPE.ACCESSORY) {
                  throw new Error('Cannot equip ' + item.name + ' as other')
                }
                break
              }
              return item.name
            })
            if (typeof(startingEquipment) !== 'object') {
              startingEquipment = {}
            }
            if (block) {
              startingEquipment.blocked = startingEquipment.blocked || {}
              startingEquipment.blocked[slot] = itemNames
            } else {
              startingEquipment[slot] = itemNames
            }
            if (randomize[i] === ':') {
              i++
            }
            args++
          }
          if (randomize[i] === ',') {
            i++
          }
          if (!args) {
            throw new Error('Expected argument')
          }
        } else if (typeof(startingEquipment) === 'undefined') {
          // Otherwise it's just turning on equipment randomization.
          startingEquipment = true
        }
        if (typeof(startingEquipment) === 'object'
            && Object.getOwnPropertyNames(startingEquipment).length === 0) {
          startingEquipment = true
        }
        options.startingEquipment = startingEquipment
        break
      } // end equipment selection from args/options
      case 'i': { // start item location selection from args/options
        if (negate) {
          options.itemLocations = false
          break
        }
        let itemLocations = options.itemLocations || true
        // Check for an argument.
        if (randomize[i] === ':') {
          i++
          let args = 0
          while (i < randomize.length && randomize[i] !== ',') {
            let arg
            let start
            // Parse the arg name.
            start = i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            const block = arg[0] === '-'
            if (block) {
              arg = arg.slice(1)
            }
            if (!arg.length) {
              throw new Error('Expected argument')
            }
            if (typeof(itemLocations) !== 'object') {
              itemLocations = {}
            }
            if (arg !== '*' && !(arg in constants.ZONE)) {
              throw new Error('Unknown zone: ' + arg)
            }
            const zone = arg
            if (randomize[i] !== ':') {
              throw new Error('Expected argument')
            }
            start = ++i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            if (!arg.length) {
              throw new Error('Expected argument')
            }
            let itemName
            let index
            if (arg === '*') {
              itemName = arg
              index = 0
            } else {
              const dashIndex = arg.lastIndexOf('-')
              if (dashIndex === -1) {
                index = 0
              } else {
                index = parseInt(arg.slice(dashIndex + 1)) - 1
                if (index < 0) {
                  throw new Error('Unknown item number: '
                                  + arg.slice(dashIndex + 1))
                }
                arg = arg.slice(0, dashIndex)
              }
              const item = items.filter(function(item) {
                let name = item.name.replace(/[^a-zA-Z0-9]/g, '')
                name = name.toLowerCase()
                return name === arg.toLowerCase()
              })[0]
              if (!item) {
                throw new Error('Unknown item: ' + arg)
              }
              itemName = item.name
              const tile = item.tiles && item.tiles.filter(function(tile) {
                if (typeof(tile.zones) !== 'undefined') {
                  return tile.zones.indexOf(constants.ZONE[zone]) !== -1
                }
              })[index]
              if (!tile) {
                throw new Error('Item not found in zone: ' + arg)
              }
            }
            if (randomize[i] !== ':') {
              throw new Error('Expected argument')
            }
            start = ++i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            if (!arg.length) {
              throw new Error('Expected argument')
            }
            const replace = arg.split('-').map(function(arg) {
              const item = items.filter(function(item) {
                let name = item.name.replace(/[^a-zA-Z0-9]/g, '')
                name = name.toLowerCase()
                return name === arg.toLowerCase()
              })[0]
              if (!item) {
                throw new Error('Unknown item: ' + arg)
              }
              return item
            })
            let locations = itemLocations
            if (block) {
              itemLocations.blocked = itemLocations.blocked || {}
              locations = itemLocations.blocked
            }
            locations[zone] = locations[zone] || {}
            const map = locations[zone][itemName] || {}
            map[index] = replace.map(function(item) {
              return item.name
            })
            locations[zone][itemName] = map
            if (randomize[i] === ':') {
              i++
            }
          }
          args++
          if (randomize[i] === ',') {
            i++
          }
          if (!args) {
            throw new Error('Expected argument')
          }
        } else if (typeof(itemLocations) === 'undefined') {
          // Otherwise it's just turning on item randomization.
          itemLocations = true
        }
        if (typeof(itemLocations) === 'object'
            && Object.getOwnPropertyNames(itemLocations).length === 0) {
          itemLocations = true
        }
        options.itemLocations = itemLocations
        break
      } // end item location selection from args/options
      case 'b': {
        // start prologue rewards selection from args/options
        if (negate) {
          options.prologueRewards = false
          break
        }
        let prologueRewards = options.prologueRewards || true
        // Check for an argument
        if (randomize[i] === ':') {
          i++
          let args = 0
          while (i < randomize.length && randomize[i] !== ',') {
            let arg
            let start
            // Parse the arg name.
            start = i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            const block = arg[0] === '-'
            if (block) {
              arg = arg.slice(1)
            }
            if (!arg.length) {
              throw new Error('Expected argument')
            }
            const item = arg
            if (['h', 'n', 'p'].indexOf(item) === -1) {
              throw new Error('Unknown reward: ' + arg)
            }
            if (randomize[i] !== ':') {
              throw new Error('Expected argument')
            }
            start = ++i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            const replaceNames = arg.split('-').map(function(arg) {
              const replace = items.filter(function(item) {
                let name = item.name.replace(/[^a-zA-Z0-9]/g, '')
                name = name.toLowerCase()
                return name === arg.toLowerCase()
              })[0]
              if (!replace) {
                throw new Error('Unknown item: ' + arg)
              }
              return replace.name
            })
            if (typeof(prologueRewards) !== 'object') {
              prologueRewards = {}
            }
            if (block) {
              prologueRewards.blocked = prologueRewards.block || {}
              prologueRewards.blocked[item] = replaceNames
            } else {
              prologueRewards[item] = replaceNames
            }
            if (randomize[i] === ':') {
              i++
            }
            args++
          }
          if (randomize[i] === ',') {
            i++
          }
          if (!args) {
            throw new Error('Expected argument')
          }
        } else if (typeof(prologueRewards) === 'undefined') {
          // Otherwise it's just turning on reward randomization.
          prologueRewards = true
        }
        if (typeof(prologueRewards) === 'object'
            && Object.getOwnPropertyNames(prologueRewards).length === 0) {
          prologueRewards = true
        }
        options.prologueRewards = prologueRewards
        break
      } // end prologue rewards selection from args/options
      case 'r': {
        // start relic locations selection from args/options
        if (negate) {
          options.relicLocations = false
          break
        }
        let relicLocations = options.relicLocations || true
        // Check for an argument.
        if (randomize[i] === ':') {
          i++
          let args = 0
          while (i < randomize.length && randomize[i] !== ',') {
            // If there's an argument it's either a location lock, a location
            // extension, or a complexity target.
            const relicNames = Object.getOwnPropertyNames(constants.RELIC)
            let arg
            let start
            // Parse the arg name.
            start = i
            while (i < randomize.length
                   && [',', ':'].indexOf(randomize[i]) === -1) {
              i++
            }
            arg = randomize.slice(start, i)
            if (!arg.length) {
              throw new Error('Expected argument')
            }
            const locations = relics.map(function(relic) {
              return relic.ability
            }).concat(extension.map(function(location) {
              return location.name
            }))
            let ext
            let leakPrevention
            let thrustSwordAbility
            let location
            let placing
            let replacing
            let blocking
            if (/^[0-9]+(-[0-9]+)?$/.test(arg)) {
              location = arg
            } else if (arg === 'x') {
              ext = true
            } else if (arg === 'r') {
              leakPrevention = true
            } else if (arg === '~r') {
              leakPrevention = false
            } else if (arg === constants.RELIC.THRUST_SWORD) {
              thrustSwordAbility = true
            } else if (arg === '~' + constants.RELIC.THRUST_SWORD) {
              thrustSwordAbility = false
            } else {
              if (arg.startsWith('@')) {
                placing = true
                arg = arg.slice(1)
              } else if (arg.startsWith('=')) {
                replacing = true
                arg = arg.slice(1)
              } else if (arg.startsWith('-')) {
                blocking = true
                arg = arg.slice(1)
              }
              location = locations.filter(function(name) {
                if (name.length > 1) {
                  const loc = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
                  return loc === arg.toLowerCase()
                }
                return name === arg
              }).pop()
              if (!location) {
                throw new Error('Invalid relic location: ' + arg)
              }
            }
            if (typeof(relicLocations) !== 'object') {
              relicLocations = {}
            }
            if (typeof(thrustSwordAbility) !== 'undefined') {
              relicLocations.thrustSwordAbility = thrustSwordAbility
            } else if (typeof(leakPrevention) !== 'undefined') {
              relicLocations.leakPrevention = leakPrevention
            } else if (randomize[i] === ':') {
              start = ++i
              while (i < randomize.length
                     && [',', ':'].indexOf(randomize[i]) === -1) {
                i++
              }
              arg = randomize.slice(start, i)
              if (ext) {
                const keys = Object.getOwnPropertyNames(constants.EXTENSION)
                const extensions = keys.map(function(key) {
                  return constants.EXTENSION[key]
                })
                if (extensions.indexOf(arg) === -1) {
                  throw new Error('Invalid relic locations extension: ' + arg)
                }
                relicLocations.extension = arg
              } else if (placing) {
                const relics = arg.split('')
                const invalid = relics.filter(function(c) {
                  if (c === '0') {
                    return false
                  }
                  return !relicNames.some(function(relic) {
                    return constants.RELIC[relic] === c
                  })
                })
                if (invalid.length) {
                  throw new Error('Invalid relic: ' + invalid[0])
                }
                relicLocations.placed = relicLocations.placed || {}
                relicLocations.placed[location] = relics.map(function(c) {
                  if (c === '0') {
                    return null
                  }
                  return c
                })
              } else if (replacing) {
                const relic = location
                const item = items.filter(function(item) {
                  let name = item.name.replace(/[^a-zA-Z0-9]/g, '')
                  name = name.toLowerCase()
                  return name === arg.toLowerCase()
                })[0]
                if (!item) {
                  throw new Error('Unknown item: ' + arg)
                }
                relicLocations.replaced = relicLocations.replaced || {}
                relicLocations.replaced[relic] = item.name
              } else if (blocking) {
                const relics = arg.split('')
                const invalid = relics.filter(function(c) {
                  if (c === '0') {
                    return false
                  }
                  return !relicNames.some(function(relic) {
                    return constants.RELIC[relic] === c
                  })
                })
                if (invalid.length) {
                  throw new Error('Invalid relic: ' + invalid[0])
                }
                relicLocations.blocked = relicLocations.blocked || {}
                relicLocations.blocked[location] = relics.map(function(c) {
                  if (c === '0') {
                    return null
                  }
                  return c
                })
              } else {
                const invalid = arg.split('').filter(function(c) {
                  if (c === '-' || c === '+') {
                    return false
                  }
                  return !relicNames.some(function(relic) {
                    return constants.RELIC[relic] === c
                  })
                })
                if (invalid.length) {
                  throw new Error('Invalid relic: ' + invalid[0])
                }
                const parts = arg.split('+')
                if (parts.length > 2) {
                  throw new Error('Invalid lock: ' + location + ':' + arg)
                }
                parts.forEach(function(part, index) {
                  let locks = part.split('-')
                  if (placing && locks.length > 1) {
                    throw new Error('Invalid placement: @' + location + ':'
                                    + arg)
                  }
                  const emptyLocks = locks.filter(function(lock) {
                    return lock.length === 0
                  })
                  locks = locks.filter(function(lock) {
                    return lock.length > 0
                  })
                  if (emptyLocks.length > 1) {
                    throw new Error('Invalid lock: ' + location + ':' + arg)
                  }
                  if (index > 0) {
                    locks = locks.map(function(lock) { return '+' + lock })
                  }
                  relicLocations[location] = relicLocations[location] || []
                  Array.prototype.push.apply(relicLocations[location], locks)
                })
              }
            } else {
              throw new Error('Expected argument')
            }
            if (randomize[i] === ':') {
              i++
            }
            args++
          }
          if (randomize[i] === ',') {
            i++
          }
          if (!args) {
            throw new Error('Expected argument')
          }
        } else if (typeof(relicLocations) === 'undefined') {
          // Otherwise it's just turning on relic randomization.
          relicLocations = true
        }
        if (typeof(relicLocations) === 'object'
            && Object.getOwnPropertyNames(relicLocations).length === 0) {
          relicLocations = true
        }
        options.relicLocations = relicLocations
        break
      } // end relic locations selection from args/options
      case 's': { // start stats selection from args/options
        if (negate) {
          options.stats = false
          break
        }
        options.stats = true
        break
      } // end stats selection from args/options
      case 'm': { // start music selection from args/options
        if (negate) {
          options.music = false
          break
        }
        options.music = true
        break
      } // end music selection from args/options
      case 'k': { // start turkey mode selection from args/options
        if (negate) {
          options.turkeyMode = false
          break
        }
        options.turkeyMode = true
        break
      } // end turkey mode selection from args/options
      case 'w': { // start writes selection from args/options
        if (negate) {
          break
        }
        let writes = []
        if (randomize[i] !== ':') {
          throw new Error('Expected argument')
        }
        i++
        let args = 0
        while (i < randomize.length && randomize[i] !== ',') {
          let address
          let value
          let start
          // Parse the address.
          start = i
          while (i < randomize.length
                 && [',', ':'].indexOf(randomize[i]) === -1) {
            i++
          }
          address = randomize.slice(start, i)
          if (!address.length) {
            throw new Error('Expected address')
          }
          address = parseInt(address)
          if (checkAddressRange(address)) {
            throw new Error('Invalid address: ' + address)
          }
          if (randomize[i] !== ':') {
            throw new Error('Expected value')
          }
          start = ++i
          while (i < randomize.length
                 && [',', ':'].indexOf(randomize[i]) === -1) {
            i++
          }
          value = randomize.slice(start, i)
          if (!value.length) {
            throw new Error('Expected value')
          }
          let isRandom = value.startsWith('n')
          let isInt = value.startsWith('0x')
          let hex
          if (isInt) {
            if (value.length <= 2) {
              throw new Error('Invalid value: ' + value)
            }
            hex = value.slice(2)
          } else {
            hex = value
          }
          if (!isRandom && (hex.length % 2 || !hex.match(/^[a-fA-F0-9]+$/))) {
            throw new Error('Invalid value: ' + value)
          }
          let type
          if (isInt || isRandom) {
            let length
            if (isRandom) {
              switch (value) {
              case 'rc': length = 1
              case 'r1': length = 1
              case 'r3': length = 1
              case 'r10': length = 1
              case 'r99': length = 1
              case 'rhc': length = 1
              case 'rs': length = 2
              case 'rw': length = 4
              case 'rr': length = 4
              case 'rl': length = 8
              default:
                throw new Error('Invalid value: ' + value)
              }
            } else {
              value = parseInt(value)
              length = hex.length
            }
            switch (length) {
            case 2:
              writes.push({
                type: 'char',
                address: address,
                value: value,
              })
              break
            case 4:
              writes.push({
                type: 'short',
                address: address,
                value: value,
              })
              break
            case 8:
              writes.push({
                type: 'word',
                address: address,
                value: value,
              })
              break
            case 16:
              writes.push({
                type: 'long',
                address: address,
                value: value,
              })
              break
            default:
              throw new Error('Invalid value: ' + value)
            }
          } else {
            const hexBytes = value.split(/([a-fA-F0-9]{2})/g)
            value = hexBytes.reduce(function(bytes, byteValue) {
              if (byteValue.length) {
                bytes.push(parseInt(byteValue, 16))
              }
              return bytes
            }, [])
            writes.push({
              type: 'string',
              address: address,
              value: value,
            })
          }
          if (randomize[i] === ':') {
            i++
          }
          args++
        }
        if (randomize[i] === ',') {
          i++
        }
        if (!args) {
          throw new Error('Expected argument')
        }
        options.writes = writes
        break
      } // end writes selection from args/options
      case 't': {
        // start tournament mode selection from args/options
        if (negate) {
          options.tournamentMode = false
          break
        }
        options.tournamentMode = true
        break
      } // end tournament mode selection from args/options
      default:
         // kick out the remainder of options
        throw new Error('Invalid randomization: ' + c)
      }
    }
    // error out if all randomization negated
    if (!Object.getOwnPropertyNames(options).length) {
      throw new Error('No randomizations')
    }
    return options
  }

  function presets() {
    try {
      if (self) {
        return self.sotnRando.presets
      } else {
        return require('../build/presets').loadPresets()
      }
    } catch (err) {
      return []
    }
  }

  function presetFromName(name) {
    const all = presets()
    return all.filter(function(preset) {
      return 'id' in preset && preset.id === name
    }).pop()
  }

  function optionsToString(options, disableRecurse) {
    if (!self && !options_array) {
      options_array = require('./options_array')
    }
    options = Object.assign({}, options)
    delete options.checkVanilla
    delete options.verbose
    Object.getOwnPropertyNames(options).forEach(function(opt) {
      if (options[opt] === false) {
        delete options[opt]
      }
    })
    const safe = presetFromName('safe')
    // Handle the edge case where there is a preset, but the remaining
    // options are the same as the preset options.
    if ('preset' in options
        && Object.getOwnPropertyNames(options).length > 1) {
      // If relicLocations is strictly true, replace it with the safe preset
      // location locks.
      const copy = Object.assign({}, options)
      delete copy.preset
      if (copy.relicLocations === true) {
        copy.relicLocations = clone(safe.options().relicLocations)
      }
      // Now compare the remaining options to the preset options.
      const preset = presetFromName(options.preset)
      if (optionsToString(copy) === optionsToString(preset.options())) {
        // If they match, the options become the preset by itself.
        options = {preset: preset.id}
      }
    }
    let randomize = []
    while (Object.getOwnPropertyNames(options).length) {
      // stunts spoilers, changes seed randomization,
      // opens statue in clock room and $0 relic in shop

      // Cycle through iterative options and push the argv if we can.
      options_array.forEach(function(indivOpt) {
        if (indivOpt.argvFlag === "bool" && indivOpt.longId in options) {
          if (options[indivOpt.longId]) {
            randomize.push(indivOpt.cliArg)
          }
          delete options[indivOpt.longId]
        }
      })
      
      // Everything else that doesn't have a boolean activation is here.
      if ('newGoalsSet' in options) { 
        // Change the goals
        randomize.push('g:' + options.newGoalsSet)
        delete options.newGoalsSet
      } else if ('startStatRandoMode' in options) {
        // Starting Stat Randomizer
        randomize.push('ss:' + options.startStatRandoMode)
        delete options.startStatRandoMode
      } else if ('mapcolorTheme' in options) {
        // switch map color
        randomize.push('m:' + options.mapcolorTheme)
        delete options.mapcolorTheme
      } else if ('alucardPaletteSet' in options) {
        // alucard's palette - crazy4blades
        randomize.push('ap:' + options.alucardPaletteSet)
        delete options.alucardPaletteSet
      } else if ('alucardLinerSet' in options) {
        // alucard's Liner - Crazy4blades
        randomize.push('al:' + options.alucardLinerSet)
        delete options.alucardLinerSet
      } else if ('excludesongs' in options) {
        // Exclude songs
        randomize.push('eds:' + options.excludesongs)
        delete options.excludesongs
      } else if ('preset' in options) {
        randomize.push('p:' + options.preset)
        delete options.preset
      } else if ('enemyDrops' in options) {
        if (options.enemyDrops) {
          let opt = 'd'
          if (typeof(options.enemyDrops) === 'object') {
            const drops = options.enemyDrops
            if (drops.blocked) {
              Object.getOwnPropertyNames(drops.blocked).forEach(
                function(enemyName) {
                  if (enemyName === '*') {
                    opt += ':-*'
                  } else {
                    opt += ':-' + enemyName.replace(/[^a-zA-Z0-9\-]/g, '')
                  }
                  opt += ':'
                  opt += drops.blocked[enemyName].map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              )
            }
            Object.getOwnPropertyNames(drops).filter(function(enemyName) {
              return enemyName !== 'blocked'
            }).forEach(function(enemyName) {
              if (enemyName === '*') {
                opt += ':*'
              } else {
                opt += ':' + enemyName.replace(/[^a-zA-Z0-9\-]/g, '')
              }
              if (drops[enemyName].length) {
                opt += ':'
                opt += drops[enemyName].map(function(dropName) {
                  if (dropName) {
                    return dropName.replace(/[^a-zA-Z0-9]/g, '')
                  }
                }).join('-')
              }
            })
          }
          randomize.push(opt)
        }
        delete options.enemyDrops
      } else if ('startingEquipment' in options) {
        if (options.startingEquipment) {
          let opt = 'e'
          const eq = options.startingEquipment
          if (typeof(eq) === 'object') {
            if (eq.blocked) {
              if ('r' in eq.blocked) {
                opt += ':-r:'
                if (eq.blocked.r) {
                  opt += eq.blocked.r.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
              if ('l' in eq.blocked) {
                opt += ':-l:'
                if (eq.blocked.l) {
                  opt += eq.blocked.l.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
              if ('h' in eq.blocked) {
                opt += ':-h:'
                if (eq.blocked.h) {
                  opt += eq.blocked.h.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
              if ('b' in eq.blocked) {
                opt += ':-b:'
                if (eq.blocked.b) {
                  opt += eq.blocked.b.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
              if ('c' in eq.blocked) {
                opt += ':-c:'
                if (eq.blocked.c) {
                  opt += eq.blocked.c.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
              if ('o' in eq.blocked) {
                opt += ':-o:'
                if (eq.blocked.o) {
                  opt += eq.blocked.o.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
              if ('a' in eq.blocked) {
                opt += ':-a:'
                if (eq.blocked.a) {
                  opt += eq.blocked.a.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
              if ('x' in eq.blocked) {
                opt += ':-x:'
                if (eq.blocked.x) {
                  opt += eq.blocked.x.map(function(name) {
                    return name.replace(/[^a-zA-Z0-9]/g, '')
                  }).join('-')
                }
              }
            }
            if ('r' in eq) {
              opt += ':r:'
              opt += eq.r.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
            if ('l' in eq) {
              opt += ':l:'
              opt += eq.l.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
            if ('h' in eq) {
              opt += ':h:'
              opt += eq.h.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
            if ('b' in eq) {
              opt += ':b:'
              opt += eq.b.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
            if ('c' in eq) {
              opt += ':c:'
              opt += eq.c.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
            if ('o' in eq) {
              opt += ':o:'
              opt += eq.o.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
            if ('a' in eq) {
              opt += ':a:'
              opt += eq.a.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
            if ('x' in eq) {
              opt += ':x:'
              opt += eq.x.map(function(name) {
                if (name) {
                  return name.replace(/[^a-zA-Z0-9]/g, '')
                }
                return ''
              }).join('-')
            }
          }
          randomize.push(opt)
        }
        delete options.startingEquipment
      } else if ('itemLocations' in options) {
        if (options.itemLocations) {
          let opt = 'i'
          if (typeof(options.itemLocations) === 'object') {
            if (options.itemLocations.blocked) {
              const zoneNames = Object.getOwnPropertyNames(constants.ZONE)
              const zones = ['*'].concat(zoneNames)
              zones.forEach(function(zone) {
                if (zone in options.itemLocations.blocked) {
                  const items = options.itemLocations.blocked[zone]
                  Object.getOwnPropertyNames(items).forEach(
                    function(itemName) {
                      const map = items[itemName]
                      if (itemName !== '*') {
                        itemName = itemName.replace(/[^a-zA-Z0-9]/g, '')
                      }
                      const indexes = Object.getOwnPropertyNames(map)
                      indexes.forEach(function(index) {
                        index = parseInt(index)
                        const replaceNames = map[index]
                        opt += ':-' + zone
                          + ':' + itemName
                          + (index > 0 ? '-' + (index + 1) : '')
                          + ':' + replaceNames.map(function(name) {
                            return name.replace(/[^a-zA-Z0-9]/g, '')
                          }).join('-')
                      })
                    }
                  )
                }
              })
            }
            const zoneNames = Object.getOwnPropertyNames(constants.ZONE)
            const zones = ['*'].concat(zoneNames)
            zones.forEach(function(zone) {
              if (zone in options.itemLocations) {
                const items = options.itemLocations[zone]
                Object.getOwnPropertyNames(items).forEach(function(itemName) {
                  const map = items[itemName]
                  if (itemName !== '*') {
                    itemName = itemName.replace(/[^a-zA-Z0-9]/g, '')
                  }
                  const indexes = Object.getOwnPropertyNames(map)
                  indexes.forEach(function(index) {
                    index = parseInt(index)
                    const replaceNames = map[index]
                    opt += ':' + zone
                      + ':' + itemName
                      + (index > 0 ? '-' + (index + 1) : '')
                      + ':' + replaceNames.map(function(name) {
                        return name.replace(/[^a-zA-Z0-9]/g, '')
                      }).join('-')
                  })
                })
              }
            })
          }
          randomize.push(opt)
        }
        delete options.itemLocations
      } else if ('prologueRewards' in options) {
        if (options.prologueRewards) {
          let opt = 'b'
          if (typeof(options.prologueRewards) === 'object') {
            const rewards = ['h', 'n', 'p']
            if (options.prologueRewards.blocked) {
              rewards.forEach(function(reward) {
                if (reward in options.prologueRewards.blocked) {
                  opt += ':-' + reward
                  options.prologueRewards.blocked[reward].forEach(
                    function(itemName) {
                      opt += ':'
                      if (itemName) {
                        opt += itemName.replace(/[^a-zA-Z0-9]/g, '')
                      }
                    }
                  )
                }
              })
            }
            rewards.forEach(function(reward) {
              if (reward in options.prologueRewards) {
                opt += ':' + reward
                options.prologueRewards[reward].forEach(function(itemName) {
                  opt += ':'
                  if (itemName) {
                    opt += itemName.replace(/[^a-zA-Z0-9]/g, '')
                  }
                })
              }
            })
          }
          randomize.push(opt)
        }
        delete options.prologueRewards
      } else if ('relicLocations' in options) {
        if (options.relicLocations) {
          let opt = 'r'
          if (typeof(options.relicLocations) === 'object') {
            const locks = []
            const keys = Object.getOwnPropertyNames(options.relicLocations)
            for (let i = 0; i < keys.length; i++) {
              if (/^[0-9]+(-[0-9]+)?$/.test(keys[i])) {
                let lock = keys[i]
                lock += ':' + options.relicLocations[keys[i]].join('-')
                locks.push(lock)
                break
              }
            }
            if (options.relicLocations.extension) {
              locks.push('x:' + options.relicLocations.extension)
            }
            if ('leakPrevention' in options.relicLocations
                && !options.relicLocations.leakPrevention) {
              locks.push('~r')
            }
            if (options.relicLocations.thrustSwordAbility) {
              locks.push(constants.RELIC.THRUST_SWORD)
            }
            const locations = relics.concat(extension)
            const self = this
            locations.filter(function(location) {
              const extensions = []
              switch (options.relicLocations.extension) {
              case constants.EXTENSION.EXTENDED:
                // This is a smaller distribution than Equipment but includes
                // all Scenic checks + GuardedPlus + some Equipment
                extensions.push(constants.EXTENSION.EXTENDED)
                extensions.push(constants.EXTENSION.GUARDEDPLUS)
                extensions.push(constants.EXTENSION.GUARDED) 
                break
              case constants.EXTENSION.SCENIC:
                extensions.push(constants.EXTENSION.SCENIC)
              case constants.EXTENSION.EQUIPMENT:
                extensions.push(constants.EXTENSION.EQUIPMENT)
	      case constants.EXTENSION.GUARDEDPLUS:
                extensions.push(constants.EXTENSION.GUARDEDPLUS)
              case constants.EXTENSION.GUARDED:
                extensions.push(constants.EXTENSION.GUARDED)
                break
              default:
                return !('extension' in location)
              }
              return !('extension' in location)
                || extensions.indexOf(location.extension) !== -1
            }).map(function(location) {
              if (typeof(location.ability) === 'string') {
                return location.ability
              }
              return location.name
            }).forEach(function(location) {
              if (options.relicLocations[location]) {
                let lock = location.replace(/[^a-zA-Z0-9]/g, '')
                lock += ':' + options.relicLocations[location].filter(
                  function(lock) {
                    return lock[0] !== '+'
                  }
                ).join('-')
                const escapes = options.relicLocations[location].filter(
                  function(lock) {
                    return lock[0] === '+'
                  }
                ).map(function(lock) {
                  return lock.slice(1)
                })
                if (escapes.length) {
                  lock += '+' + escapes.join('-')
                }
                locks.push(lock)
              }
            })
            if (options.relicLocations.placed) {
              const placed = options.relicLocations.placed
              Object.getOwnPropertyNames(placed).forEach(function(location) {
                const relics = placed[location].map(function(relic) {
                  if (relic === null) {
                    return '0'
                  }
                  return relic
                })
                locks.push('@' + location + ':' + relics.join(''))
              })
            }
            if (options.relicLocations.replaced) {
              const replaced = options.relicLocations.replaced
              Object.getOwnPropertyNames(replaced).forEach(function(relic) {
                locks.push('=' + relic + ':' + replaced[relic])
              })
            }
            if (options.relicLocations.blocked) {
              const blocked = options.relicLocations.blocked
              Object.getOwnPropertyNames(blocked).forEach(function(location) {
                const relics = blocked[location].map(function(relic) {
                  if (relic === null) {
                    return '0'
                  }
                  return relic
                })
                locks.push('-' + location + ':' + relics.join(''))
              })
            }
            if (locks.length) {
              opt += ':' + locks.join(':')
            }
          }
          randomize.push(opt)
        }
        delete options.relicLocations
      } else if ('stats' in options) {
        if (options.stats) {
          randomize.push('s')
        }
        delete options.stats
      } else if ('music' in options) {
        if (options.music) {
          randomize.push('m')
        }
        delete options.music
      } else if ('writes' in options) {
        if (options.writes) {
          let opt = 'w'
          options.writes.forEach(function(write) {
            opt += ':' + numToHex(write.address) + ':'
            let valueCheck
            valueCheck = String(write.value)
            switch (write.type) {
            case 'char':
              if (write.value === 'random') {
                opt += 'rc'
              } else if (write.value === 'random1') {
                opt += 'r1'
              } else if (write.value === 'random3') {
                opt += 'r3'
              } else if (write.value === 'random10') {
                opt += 'r10'
              } else if (write.value === 'random99') {
                opt += 'r99'
              } else if (valueCheck.includes('randomHexChar')) {
                opt += 'rhc'
              } else {
                opt += numToHex(write.value, 2)
              }
              break
            case 'short':
              if (write.value === 'random') {
                opt += 'rs'
              } else if (write.value === 'randomRelic') {
                opt += 'rr'
              } else {
                opt += numToHex(write.value, 4)
              }
              break
            case 'word':
              if (write.value === 'random') {
                opt += 'rw'
              } else {
                opt += numToHex(write.value, 8)
              }
              break
            case 'long':
              if (write.value === 'random') {
                opt += 'rl'
              } else {
                opt += numToHex(write.value, 16)
              }
              break
            case 'string':
              opt += bufToHex(write.value)
              break
            }
          })
          randomize.push(opt)
        }
        delete options.writes
      } else {
        const unknown = Object.getOwnPropertyNames(options).pop()
        throw new Error('Unknown options: ' + unknown)
      }
    }
    if (!randomize.length) {
      throw new Error('No randomizations')
    }
    randomize = randomize.reduce(function(str, opt, index) {
      if (opt.length > 1 && index < randomize.length - 1) {
        opt += ','
      }
      return str + opt
    }, '')
    // Handle the edge case where the options are the same as a preset.
    if (!disableRecurse) {
      const preset = presets().filter(function(preset) {
        if (preset instanceof Preset) {
          const options = preset.options()
          if (preset === safe) {
            options.relicLocations = true
          }
          return optionsToString(options, true) === randomize
        }
      }).pop()
      if (preset) {
        randomize = 'p:' + preset.id
      }
    }
    return randomize
  }

  function optionsToUrl(version, options, checksum, seed, baseUrl) {
    options = optionsToString(options)
    const args = []
    const releaseBaseUrl = constants.optionsUrls[constants.defaultOptions]
    if (version.match(/-/)) {
      baseUrl = constants.devBaseUrl
      if (options !== constants.defaultOptions) {
        args.push(options)
      }
    } else if (!baseUrl || baseUrl === releaseBaseUrl) {
      if (options in constants.optionsUrls) {
        baseUrl = constants.optionsUrls[options]
      } else {
        baseUrl = releaseBaseUrl
        args.push(options)
      }
    } else {
      args.push(options)
    }
    if (typeof(checksum) === 'number') {
      args.push(checksum.toString(16))
    } else if (checksum !== undefined) {
      args.push(checksum)
    }
    if (seed !== undefined) {
      args.push(encodeURIComponent(seed))
    }
    let url = baseUrl
    if (args.reduce(function(prev, next) {
      if (next !== '') {
        return true
      }
      return prev
    }, false)) {
      url += '?' + args.join(',')
    }
    return url
  }

  function optionsFromUrl(url) {
    url = new URL(url)
    const args = url.search.slice(1).split(',')
    const baseUrl = url.origin + url.pathname
    const presets = Object.getOwnPropertyNames(constants.optionsUrls)
    if (args.length < 4) {
      for (let i = 0; i < presets.length; i++) {
        if (constants.optionsUrls[presets[i]] === baseUrl) {
          if (args.length === 1) {
            args.unshift(undefined)
          }
          args.unshift(presets[i])
          break
        }
      }
    }
    let options
    let checksum
    let seed
    if (args.length > 2) {
      options = optionsFromString(args.slice(0, args.length - 2).join(','))
    } else {
      options = optionsFromString(constants.defaultOptions)
    }
    seed = decodeURIComponent(args.pop())
    checksum = parseInt(args.pop(), 16)
    return {
      options: options,
      checksum: checksum,
      seed: seed,
    }
  }

  function toGameString(text) {
    const string = []
    for (let i = 0; i < text.length; i++) {
      if (text[i] in constants.characterMap) {
        const bytes = constants.characterMap[text[i]]
        string.push(bytes[0], bytes[1])
      } else if (text[i].match(/[a-zA-Z ]/)) {
        string.push(text.charCodeAt(i))
      } 
    }
    return string
  }

  function writeMenuText(data, text, range) {
    const string = toGameString(text)
    let length = Math.min(string.length, range.length)
    if (string[length - 1] & 0x80) {
      length--
    }
    data.writeString(range.start, string.slice(0, length).concat([0x00]))
  }

  function setSeedText(data, seed, version, preset, tournament) {
    const seedRange = {
      start: 0x04389c6c,
      length: 30,
    }
    const presetRange = {
      start: 0x04389c8c,
      length: 50,
    }
    data.writeShort(0x043930c4, 0x78b4)
    data.writeShort(0x043930d4, 0x78d4)
    data.writeShort(0x0439312c, 0x78b4)
    data.writeShort(0x0439313c, 0x78d4)
    data.writeShort(0x04393484, 0x78b4)
    data.writeShort(0x04393494, 0x78d4)
    writeMenuText(data, seed, seedRange)
    writeMenuText(
      data,
      version + ' ' + (preset || '') + (tournament ? ' tournament' : ''),
      presetRange
    )
  }

  function saltSeed(version, options, seed, nonce) {
    nonce = nonce || 0
    return JSON.stringify({
      version: version,
      tournamentMode: 'tournamentMode' in options,
      seed: seed,
      nonce: nonce,
    })
  }

  function restoreFile(data, file) {
    const dataLength = file.len + Math.floor(file.len / 0x800) * 0x130
    data = data.slice(file.pos, file.pos + dataLength)
    file = Buffer.alloc(file.len)
    let curr = file
    while (data.length) {
      curr.set(data.slice(0, 0x800))
      curr = curr.slice(0x800)
      data = data.slice(0x800 + 0x130)
    }
    return file
  }

  function formatObject(obj, indent, hex) {
    indent = indent || 0
    if (Array.isArray(obj)) {
      let padFirst
      let padLast
      if (obj.length > 0) {
        padFirst = typeof(obj[0]) !== 'object'
        padLast = typeof(obj[obj.length - 1]) !== 'object'
      }
      return '[' + (padFirst ? ' ' : '') + obj.map(function(el) {
        return formatObject(el, indent, hex)
      }).join(', ') + (padLast ? ' ' : '') + ']'
    }
    switch (typeof(obj)) {
    case 'string':
      return '\'' + entry[1].replace(/'/g, '\\\'') + '\''
    case 'number':
      if (hex) {
        return numToHex(obj)
      }
      return obj.toString(10)
    case 'object':
      const outer = Array(indent).fill(' ').join('')
      const inner = Array(indent + 2).fill(' ').join('')
      const lines = []
      for (entry of Object.entries(obj)) {
        let name = inner + entry[0] + ': '
        let value
        switch (entry[0]) {
        case 'ability':
          const names = Object.getOwnPropertyNames(constants.RELIC)
          value = 'RELIC.' + names.filter(function(name) {
            return constants.RELIC[name] === entry[1]
          })[0]
          break
        case 'enemy':
          if (entry[1] === constants.GLOBAL_DROP) {
            value = 'GLOBAL_DROP'
          } else {
            value = entry[1]
          }
          break
        case 'type':
          value = 'TYPE.' + constants.typeNames[entry[1]]
          break
        case 'zones':
          value = '[ ' + entry[1].map(function(zoneId) {
            return 'ZONE.' + constants.zoneNames[zoneId]
          }).join(', ') + ' ]'
          break
        case 'candle':
        case 'sprite':
        case 'special':
        case 'extra':
        case 'flags':
          value = numToHex(entry[1], 2)
          break
        case 'offset':
        case 'icon':
        case 'palette':
        case 'spell':
        case 'drawFlags':
          value = numToHex(entry[1], 4)
          break
        case 'elements':
          value = '0x' + bufToHex(entry[1])
          break
        case 'nameAddress':
        case 'descriptionAddress':
        case 'tiles':
        case 'defs':
          value = numToHex(entry[1], 8)
          break
        case 'hasSpell':
          value = entry[1].toString()
          break
        case 'handType':
          value = 'HAND_TYPE.' + constants.handTypeNames[entry[1]]
          break
        default:
          let hex
          const hexTypes = [
            'addresses',
            'blacklist',
            'entities',
            'dropAddresses',
          ]
          if (hexTypes.indexOf(entry[0]) !== -1) {
            hex = true
          }
          value = formatObject(entry[1], indent + 2, hex)
          break
        }
        lines.push(name + value + ',')
      }
      return '{\n' + lines.join('\n') + '\n' + outer + '}'
    }
    return obj.toString()
  }

  function formatInfo(info, verbosity) {
    if (!info) {
      return ''
    }
    const props = []
    for (let level = 0; level <= verbosity; level++) {
      Object.getOwnPropertyNames(info[level]).forEach(function(prop) {
        if (props.indexOf(prop) === -1) {
          props.push(prop)
        }
      })
    }
    const lines = []
    props.forEach(function(prop) {
      for (let level = 0; level <= verbosity; level++) {
        if (info[level][prop]) {
          let text = prop + ':'
          if (Array.isArray(info[level][prop])) {
            text += '\n' + info[level][prop].map(function(item) {
              return '  ' + item
            }).join('\n')
          } else {
            text += ' ' + info[level][prop]
          }
          lines.push(text)
        }
      }
    })
    return lines.join('\n')
  }

  function newInfo() {
    const MAX_VERBOSITY = 5
    return Array(MAX_VERBOSITY + 1).fill(null).map(function() {
      return {}
    })
  }

  function mergeInfo(info, newInfo) {
    if (newInfo) {
      info.forEach(function(level, index) {
        merge.call(level, newInfo[index])
      })
    }
  }

  function sanitizeResult(result) {
    if (result.mapping) {
      Object.getOwnPropertyNames(result.mapping).forEach(function(location) {
        const relic = result.mapping[location]
        result.mapping[location] = Object.assign({}, relic, {
          replaceWithItem: undefined,
          replaceWithRelic: undefined,
        })
      })
    }
    if (result.relics) {
      result.relics = result.relics.map(function(relic) {
        return Object.assign({}, relic, {
          replaceWithItem: undefined,
          replaceWithRelic: undefined,
        })
      })
    }
    if (result.locations) {
      result.locations = result.locations.map(function(location) {
        return Object.assign({}, location, {
          replaceWithItem: undefined,
          replaceWithRelic: undefined,
        })
      })
    }
    if (result.trackbyte) {
      // console.log('trackbyte: ' + result.trackbyte)
    }
  }

  function shuffled(rng, array) {
    const copy = array.slice()
    const shuffled = []
    while (copy.length) {
      const rand = Math.floor(rng() * copy.length)
      shuffled.push(copy.splice(rand, 1)[0])
    }
    return shuffled
  }

  function isRelic(entity) {
    return entity.data.readUInt16LE(4) === 0x000b
  }

  function isItem(entity) {
    return entity.data.readUInt16LE(4) === 0x000c
  }

  function isCandle(zone, entity) {
    const states = []
    switch (zone.id) {
    case constants.ZONE.ST0:
      states.push(0x20, 0x30, 0x80, 0x90)
      break
    case constants.ZONE.ARE:
      states.push(0x10)
      break
    case constants.ZONE.CAT:
      states.push(0x00, 0x10, 0x20)
      break
    case constants.ZONE.CHI:
      states.push(0x00, 0x10)
      break
    case constants.ZONE.DAI:
      states.push(0x00, 0x10)
      break
    case constants.ZONE.LIB:
      states.push(0x00)
      break
    case constants.ZONE.NO0:
      states.push(0x00, 0x10, 0x20, 0x80)
      break
    case constants.ZONE.NO1:
      states.push(0x50, 0x60)
      break
    case constants.ZONE.NO2:
      states.push(0x00, 0x10, 0x20, 0x30, 0x40, 0x60)
      break
    case constants.ZONE.NO3:
    case constants.ZONE.NP3:
      states.push(0x00)
      break
    case constants.ZONE.NO4:
      states.push(0x00, 0x50, 0x60)
      break
    case constants.ZONE.NZ0:
      states.push(0x00, 0x10, 0x20)
      break
    case constants.ZONE.NZ1:
      states.push(0x00, 0x10, 0x40, 0x50, 0x60)
      break
    case constants.ZONE.TOP:
      states.push(0x20, 0x30, 0x60)
      break
    case constants.ZONE.RARE:
      states.push(0x10)
      break
    case constants.ZONE.RCAT:
      states.push(0x00, 0x10, 0x20)
      break
    case constants.ZONE.RCHI:
      states.push(0x00, 0x10)
      break
    case constants.ZONE.RDAI:
      states.push(0x00, 0x10)
      break
    case constants.ZONE.RLIB:
      states.push(0x00)
      break
    case constants.ZONE.RNO0:
      states.push(0x00, 0x10, 0x20, 0x80)
      break
    case constants.ZONE.RNO1:
      states.push(0x50, 0x60)
      break
    case constants.ZONE.RNO2:
      states.push(0x00, 0x10, 0x20, 0x30, 0x40, 0x60)
      break
    case constants.ZONE.RNO3:
      states.push(0x00)
      break
    case constants.ZONE.RNO4:
      states.push(0x00, 0x50, 0x60)
      break
    case constants.ZONE.RNZ0:
      states.push(0x00, 0x10, 0x20)
      break
    case constants.ZONE.RNZ1:
      states.push(0x10, 0x40, 0x50, 0x60)
      break
    case constants.ZONE.RTOP:
      states.push(0x20, 0x30, 0x60)
      break
    }
    const id = entity.data.readUInt16LE(4)
    return id === 0xa001 && states.indexOf(entity.data[9] & 0xf0) !== -1
  }

  function isContainer(zone, entity) {
    const id = entity.data.readUInt16LE(4)
    const ids = []
    switch (zone.id) {
    case constants.ZONE.CAT:
      if (id == 0x002c) {
        return entity.data[8] > 0
      }
      ids.push({
        id: 0x0025,
      })
      ids.push({
        id: 0xa001,
        states: [ 0x70 ],
      })
      break
    case constants.ZONE.CHI:
      ids.push({
        id: 0x0018,
      })
      break
    case constants.ZONE.RCHI:
      ids.push({
        id: 0x0020,
      })
      break
    case constants.ZONE.DAI:
    case constants.ZONE.RDAI:
    case constants.ZONE.RNO4:
      ids.push({
        id: 0xa001,
        states: [ 0x70, 0x80 ],
      })
      break
    case constants.ZONE.RLIB:
      ids.push({
        id: 0x0029,
      })
      ids.push({
        id: 0xa001,
        states: [ 0x70, 0x90 ],
      })
      break
    case constants.ZONE.LIB:
      if (id == 0x003d) {
        return entity.data[9] === 0
      }
      ids.push({
        id: 0xa001,
        states: [ 0x70, 0x90 ],
      })
      break
    case constants.ZONE.NO1:
      ids.push({
        id: 0xa001,
        states: [ 0x70, 0x80 ],
      })
      break
    case constants.ZONE.RNO1:
      ids.push({
        id: 0xa001,
        states: [ 0x70, 0x80 ],
      })
      break
    case constants.ZONE.NO2:
    case constants.ZONE.RNO2:
      ids.push({
        id: 0xa001,
        states: [ 0x70 ],
      })
      break
    case constants.ZONE.NO4:
    case constants.ZONE.BO3:
      ids.push({
        id: 0xa001,
        states: [ 0x70 ],
      })
      break
    case constants.ZONE.NZ0:
      ids.push({
        id: 0x0034,
      }, {
        id: 0x0035,
      }, {
        id: 0x0036,
      }, {
        id: 0x0037,
      })
      break
    case constants.ZONE.TOP:
    case constants.ZONE.RTOP:
      ids.push({
        id: 0xa001,
        states: [ 0x70, 0x80, 0x90 ],
      })
      ids.push({
        id: 0x001b,
      })
      break
    case constants.ZONE.RCAT:
      ids.push({
        id: 0xa001,
        states: [ 0x70 ],
      })
      ids.push({
        id: 0x002e,
      })
      break
    case constants.ZONE.RNO3:
      ids.push({
        id: 0x0045,
      })
      break
    case constants.ZONE.RNZ0:
      ids.push({
        id: 0x0027,
      })
      ids.push({
        id: 0x0028,
      })
      ids.push({
        id: 0x0029,
      })
      ids.push({
        id: 0x002a,
      })
      ids.push({
        id: 0x002b,
      })
      break
    }
    for (let i = 0; i < ids.length; i++) {
      if (ids[i].id === id) {
        if ('states' in ids[i]
            && ids[i].states.indexOf(entity.data[9]) === -1) {
          return false
        }
        return true
      }
    }
  }

  function containedItem(data, zone, entity) {
    let index
    const entId = entity.data.readUInt16LE(4)
    const state = entity.data.readUInt16LE(8)
    switch (zone.id) {
    case constants.ZONE.RCHI:
    case constants.ZONE.CHI: {
      index = state + 3
      break
    }
    case constants.ZONE.NZ0: {
      switch (entId) {
      case 0x0034:
        switch (state) {
        case 0x0003:
          index = 6
          break
        case 0x0004:
          index = 10
          break
        default:
          index = state
          break
        }
        break
      case 0x0035:
        index = state + 3
        break
      case 0x0036:
        index = state + 7
        break
      case 0x0037:
        switch (state) {
        case 0x002:
          return {
            index: state,
            item: relicFromName('Bat Card')
          }
        case 0x0003:
          return {
            index: state,
            item: relicFromName('Skill of Wolf')
          }
        }
      }
      break
    }
    case constants.ZONE.TOP:
      if (entId === 0x001b) {
        index = 2 - state
        break
      }
    case constants.ZONE.LIB:
      if (entId === 0x003d) {
        index = state + 1
        break
      }
    case constants.ZONE.RLIB:
      if (entId === 0x0029) {
        index = state + 6
        break
      }
    case constants.ZONE.CAT: {
      if (entId === 0x0025) {
        index = 4 * state 
        break
      }
    }
    case constants.ZONE.RCAT: {
      if (entId === 0x002e) {
        index = 7 * state + 1
        break
      }
    }
    case constants.ZONE.NO1:
      if ((state >> 8) === 0x80) {
        index = 3 + (state & 0xff)
        break
      }
    case constants.ZONE.DAI:
    case constants.ZONE.LIB:
    case constants.ZONE.NO2:
    case constants.ZONE.NO4:
    case constants.ZONE.BO3:
    case constants.ZONE.RDAI:
    case constants.ZONE.RNO1:
    case constants.ZONE.RNO2:
    case constants.ZONE.RNO4:
    case constants.ZONE.RTOP:
      index = entity.data[8]
      break
    default:
      index = entity.data.readUInt16LE(8)
      break
    }
    const id = data.readUInt16LE(zone.items + 0x2 * index)
    const item = itemFromTileId(items, id)
    return {
      index: index,
      item: item,
    }
  }

  function relicFromAbility(ability) {
    return relics.filter(function(relic) {
      return relic.ability === ability
    }).pop()
  }

  function relicFromName(name) {
    return relics.filter(function(relic) {
      return relic.name === name
    }).pop()
  }

  function enemyFromIdString(idString) {
    const enemiesDrops = enemies.enemiesDrops
    const dashIndex = idString.lastIndexOf('-')
    let enemyName = idString.toLowerCase()
    let level
    if (dashIndex !== -1) {
      level = parseInt(enemyName.slice(dashIndex + 1))
      enemyName = idString.slice(0, dashIndex).toLowerCase()
    }
    return enemiesDrops.filter(function(enemy) {
      const name = enemy.name.toLowerCase().replace(/[^a-zA-Z0-9]/g, '')
      if (name === enemyName) {
        if (typeof(level) !== 'undefined') {
          return enemy.level === level
        }
        return true
      }
    }).pop()
  }

  function Preset(
    id,
    name,
    description,
    author,
    knowledgeCheck,
    metaExtension,
    metaComplexity,
    itemStats,
    timeFrame,
    moddedLevel,
    castleType,
    transformEarly,
    transformFocus,
    winCondition,
    weight,
    hidden,
    override,
    enemyDrops,
    startingEquipment,
    itemLocations,
    prologueRewards,
    relicLocations,
    stats,
    itemNameRandoMode,
    music,
    turkeyMode,
    colorrandoMode,
    magicmaxMode,
    antiFreezeMode,
    mypurseMode,
    iwsMode,
    fastwarpMode,
    noprologueMode,
    unlockedMode,
    surpriseMode,
    enemyStatRandoMode,
    elemChaosMode,
    shopPriceRandoMode,
    startRoomRandoMode,
    startRoomRando2ndMode,
    dominoMode,
    rlbcMode,
    immunityPotionMode,
    godspeedMode,
    libraryShortcut,
    singleHitGearMode,
    revCastleTeleportRando,
    zeroDollarRelicMode,
    openClockStatueMode,
    spikeRoomRando,
    lycanMode,
    warlockMode,
    nimbleLiteMode,
    levelOneMode,
    instantDeathMode,
    cornucopiaMode,
    enhancedWeaponsMode,
    gravityBoostMode,
    mapRevealMode,
    dashSoundRandoMode,
    newGoalsSet,
    startStatRandoMode,
    writes,
  ) {
    this.id = id
    this.name = name
    this.description = description
    this.author = author
    this.weight = weight
    this.knowledgeCheck = knowledgeCheck
    this.metaExtension = metaExtension
    this.metaComplexity = metaComplexity
    this.itemStats = itemStats
    this.timeFrame = timeFrame
    this.moddedLevel = moddedLevel
    this.castleType = castleType
    this.transformEarly = transformEarly
    this.transformFocus = transformFocus
    this.winCondition = winCondition
    this.hidden = hidden
    this.override = override
    this.enemyDrops = enemyDrops
    this.startingEquipment = startingEquipment
    this.itemLocations = itemLocations
    this.prologueRewards = prologueRewards
    this.relicLocations = relicLocations
    this.stats = stats
    this.itemNameRandoMode = itemNameRandoMode
    this.music = music
    this.turkeyMode = turkeyMode
    this.colorrandoMode = colorrandoMode
    this.magicmaxMode = magicmaxMode
    this.antiFreezeMode = antiFreezeMode
    this.mypurseMode = mypurseMode
    this.iwsMode = iwsMode
    this.fastwarpMode = fastwarpMode
    this.noprologueMode = noprologueMode
    this.unlockedMode = unlockedMode
    this.surpriseMode = surpriseMode
    this.enemyStatRandoMode = enemyStatRandoMode
    this.elemChaosMode = elemChaosMode
    this.shopPriceRandoMode = shopPriceRandoMode
    this.startRoomRandoMode = startRoomRandoMode
    this.startRoomRando2ndMode = startRoomRando2ndMode
    this.dominoMode = dominoMode
    this.rlbcMode = rlbcMode
    this.immunityPotionMode = immunityPotionMode
    this.godspeedMode = godspeedMode
    this.libraryShortcut = libraryShortcut
    this.singleHitGearMode = singleHitGearMode
    this.revCastleTeleportRando = revCastleTeleportRando
    this.zeroDollarRelicMode = zeroDollarRelicMode
    this.openClockStatueMode = openClockStatueMode
    this.spikeRoomRando = spikeRoomRando
    this.lycanMode = lycanMode
    this.warlockMode = warlockMode
    this.nimbleLiteMode = nimbleLiteMode
    this.levelOneMode = levelOneMode
    this.instantDeathMode = instantDeathMode
    this.cornucopiaMode = cornucopiaMode
    this.enhancedWeaponsMode = enhancedWeaponsMode
    this.gravityBoostMode = gravityBoostMode
    this.mapRevealMode = mapRevealMode
    this.dashSoundRandoMode = dashSoundRandoMode
    this.newGoalsSet = newGoalsSet
    this.startStatRandoMode = startStatRandoMode
    if (writes) {
      this.writes = writes
    }
  }

  function clone(obj) {
    if (obj === null) {
      return null
    }
    if (obj === undefined) {
      return null
    }
    if (Array.isArray(obj)) {
      return obj.slice().map(clone)
    } else if (typeof(obj) === 'object' && obj) {
      return Object.getOwnPropertyNames(obj).reduce(function(copy, prop) {
        copy[prop] = clone(obj[prop])
        return copy
      }, {})
    }
    return obj
  }

  function merge(obj, verbose) {
    const self = this
    Object.getOwnPropertyNames(obj).forEach(function(prop) {
      if (Array.isArray(obj[prop])) {
        self[prop] = clone(obj[prop])
      } else if (typeof(obj[prop]) === 'object') {
        if (Array.isArray(self[prop])) {
          self[prop] = clone(obj[prop])
        } else if (typeof(self[prop]) === 'object') {
          merge.call(self[prop], obj[prop])
        } else {
          self[prop] = clone(obj[prop])
        }
      } else {
        self[prop] = clone(obj[prop])
      }
    })
  }

  Preset.options = function options(options) {
    options = clone(options)
    if (options.preset) {
      let preset = presets().filter(function(preset) {
        return preset.id === options.preset
      }).pop()
      if (!preset && !self) {
        try {
          preset = require('../build/presets/' + options.preset)
        } catch (err) {
          if (err.code !== 'MODULE_NOT_FOUND') {
            console.error(err.stack)
            throw new Error('Error loading preset: ' + options.preset)
          }
        }
      }
      if (!preset) {
        throw new Error('Unknown preset: ' + options.preset)
      }
      delete options.preset
      const presetOptions = preset.options()
      // temp solution for complexity iossues in teh website
      let relicLocations = presetOptions.relicLocations;
      let myOverride = false;
      if(options.relicLocations) {
        Object.getOwnPropertyNames(options.relicLocations).forEach(function (key) {
          if (/^[0-9]+(-[0-9]+)?/.test(key)) {
            myOverride = true;
            // console.log({myOverride})
          }
        })
      }
      if( myOverride) {
        Object.getOwnPropertyNames(relicLocations).forEach(function (key) {
          if (/^[0-9]+(-[0-9]+)?/.test(key)) {
            goals = relicLocations[key]
            // console.log({key, goals, relicLocations});
            delete relicLocations[key]
          }
        })
      }
      merge.call(presetOptions, options)
      return presetOptions
    }
    return options
  }

  Preset.prototype.toString = function toString() {
    return optionsToString.bind(this, this.options())()
  }

  Preset.prototype.options = function options() {
    const options = Object.assign({}, this)
    delete options.id
    delete options.name
    delete options.description
    delete options.author
    delete options.weight
    delete options.knowledgeCheck
    delete options.metaExtension
    delete options.metaComplexity
    delete options.itemStats
    delete options.timeFrame
    delete options.moddedLevel
    delete options.castleType
    delete options.transformEarly
    delete options.transformFocus
    delete options.winCondition
    delete options.hidden
    delete options.override
    return clone(options)
  }

  // Helper class to create relic location locks.
  function PresetBuilder(metadata) {
    this.metadata = metadata
    // Aliases.
    this.zoneAliases = {}
    this.enemyAliases = {}
    this.relicAliases = {}
    this.locationAliases = {}
    this.itemAliases = {}
    // The collection of enemy drops.
    this.drops = true
    // The collection of starting equipment.
    this.equipment = true
    // The collection of item locations.
    this.items = true
    // The collection of prologue rewards.
    this.rewards = true
    // The collection of location locks.
    this.locations = true
    // The collection of escape requirements.
    this.escapes = {}
    // The relic locations extension.
    this.extension = constants.EXTENSION.GUARDED
    // Leak prevention.
    this.leakPrevention = true
    // Thrust sword ability.
    this.thrustSword = false
    // The complexity goal.
    this.target = undefined
    this.goal = undefined
    // Item stats randomization.
    this.stats = true
    // Music randomization.
    this.music = true
    // Turkey mode.
    this.turkey = true
    // Color Palette Rando mode.
    this.colorrando = false
    // Magic Max mode.
    this.magicmax = false
    // AntiFreeze mode.
    this.antifreeze = false
    // That's My Purse mode.
    this.mypurse = false
    // Infinite Wing Smash mode.
    this.iws = false
    // Fast Warp mode.
    this.fastwarp = false
    // Item Name Rando mode.
    this.itemnamerando = false
    // No Prologue mode.
    this.noprologue = false
    // Unlocked mode.
    this.unlocked = false
    // Surprise mode.
    this.surprise = false
    // enemyStatRando mode.
    this.enemyStatRando = false
    // elemental chaos.
    this.elemChaos = false
    // shopPriceRando mode.
    this.shopPriceRando = false
    // startRoomRando mode.
    this.startRoomRando = false
    // startRoomRando2nd mode.
    this.startRoomRando2nd = false
    // guaranteed drops mode.
    this.domino = false
    // reverse library cards mode.
    this.rlbc = false
    // immunity potions mode.
    this.immunityPotion = false
    // godspeed mode.
    this.godspeed = false
    // library shortcut.
    this.libShort = false
    // Single-Hit Gears
    this.singleHitGear = false
    // Reverse Castle Teleport Randomizer
    this.revCastleTeleport = false
    // Zero Dollar Relics in Library
    this.zeroDollarRelic = false
    // Opens the Clock Room Statue
    this.openClockStatue = false
    // Randomize Spike Room
    this.spikeRoom = false
    // Allow Full Wolf Use
    this.lycan = false
    // Warlock mode (reduced spell mp, free mist)
    this.warlock = false
    // Nimble Lite mode (Free Grav and Bat)
    this.nimbleLite = false
    // Alucard is always level 1
    this.levelone = false
    // Alucard dies in one hit
    this.instantDeath = false
    // enemies can drop any item
    this.cornucopia = false
    // enhance Weapons
    this.enhancedWeapons = false
    // gravity boost
    this.gravityBoost = false
    // map reveal
    this.mapReveal = false
    // map reveal
    this.dashSoundRando = false
    // new goals for completion.
    this.newGoals = undefined
    // Starting Stat Randomizer
    this.startStatRando = undefined
    // Arbitrary writes.
    this.writes = undefined
  }

  function getZoneAlias(alias) {
    if (alias in this.zoneAliases) {
      return this.zoneAliases[alias]
    }
    return alias
  }

  function getEnemyAlias(alias) {
    if (alias in this.enemyAliases) {
      return this.enemyAliases[alias]
    }
    return alias
  }

  function getRelicAlias(alias) {
    if (alias in this.relicAliases) {
      return this.relicAliases[alias]
    }
    return alias
  }

  function getLocationAlias(alias) {
    if (alias in this.locationAliases) {
      return this.locationAliases[alias]
    }
    return alias
  }

  function getItemAlias(alias) {
    if (alias in this.itemAliases) {
      return this.itemAliases[alias]
    }
    return alias
  }

  function locationFromName(name) {
    const relic = relicFromName(name)
    if (relic) {
      return relic.ability
    }
    return name
  }

  function locksFromArray(locks) {
    const self = this
    return locks.map(function(lock) {
      // console.log(lock)
      return lock.split(/\s*\+\s*/).map(function(name) {
        return relicFromName(getRelicAlias.call(self, name)).ability
      }).join('')
    })
  }

  PresetBuilder.fromJSON = function fromJSON(json) {
    const builder = new PresetBuilder(json.metadata)
    if ('alias' in json) {
      json.alias.forEach(function(alias) {
        if ('zone' in alias) {
          builder.zoneAlias(alias.zone, alias.alias)
        }
        if ('enemy' in alias) {
          builder.enemyAlias(alias.enemy, alias.alias)
        }
        if ('relic' in alias) {
          builder.relicAlias(alias.relic, alias.alias)
        }
        if ('location' in alias) {
          builder.locationAlias(alias.relic, alias.alias)
        }
        if ('item' in alias) {
          builder.itemAlias(alias.item, alias.alias)
        }
      })
    }
    if ('inherits' in json) {
      builder.inherits(json.inherits)
    }
    if ('itemLocations' in json) {
      if (typeof(json.itemLocations) === 'boolean') {
        builder.itemLocations(json.itemLocations)
      } else if (Array.isArray(json.itemLocations)) {
        json.itemLocations.forEach(function(itemLocation) {
          let zone = getZoneAlias.call(builder, itemLocation.zone)
          if (zone !== '*') {
            zone = constants.ZONE[zone]
          }
          const args = [zone, itemLocation.item]
          if ('index' in itemLocation) {
            args.push(itemLocation.index)
          }
          args.push(itemLocation.replacement)
          builder.itemLocations.apply(builder, args)
        })
      } else {
        throw new Error('unsupported itemLocations type')
      }
    }
    if ('blockItems' in json) {
      json.blockItems.forEach(function(itemLocation) {
        let zone = getZoneAlias.call(builder, itemLocation.zone)
        if (zone !== '*') {
          zone = constants.ZONE[zone]
        }
        const args = [zone, itemLocation.item]
        if ('index' in itemLocation) {
          args.push(itemLocation.index)
        }
        args.push(itemLocation.replacement)
        builder.blockItem.apply(builder, args)
      })
    }
    if ('enemyDrops' in json) {
      if (typeof(json.enemyDrops) === 'boolean') {
        builder.enemyDrops(json.enemyDrops)
      } else if (Array.isArray(json.enemyDrops)) {
        json.enemyDrops.forEach(function(enemyDrop) {
          const args = [enemyDrop.enemy]
          if ('level' in enemyDrop) {
            args.push(enemyDrop.level)
          }
          Array.prototype.push.apply(args, enemyDrop.items)
          builder.enemyDrops.apply(builder, args)
        })
      } else {
        throw new Error('unsupported enemyDrops type')
      }
    }
    if ('blockDrops' in json) {
      json.blockDrops.forEach(function(enemyDrop) {
        const args = [enemyDrop.enemy]
        if ('level' in enemyDrop) {
          args.push(enemyDrop.level)
        }
        args.push(enemyDrop.items)
        builder.blockDrops.apply(builder, args)
      })
    }
    if ('prologueRewards' in json) {
      if (typeof(json.prologueRewards) === 'boolean') {
        builder.prologueRewards(json.prologueRewards)
      } else if (Array.isArray(json.prologueRewards)) {
        json.prologueRewards.forEach(function(prologueReward) {
          builder.prologueRewards(
            prologueReward.item,
            prologueReward.replacement,
          )
        })
      } else {
        throw new Error('unsupported prologueRewards type')
      }
    }
    if ('blockRewards' in json) {
      json.blockRewards.forEach(function(blockedReward) {
        builder.blockReward(
          blockedReward.item,
          blockedReward.replacement,
        )
      })
    }
    if ('startingEquipment' in json) {
      if (typeof(json.startingEquipment) === 'boolean') {
        builder.startingEquipment(json.startingEquipment)
      } else if (Array.isArray(json.startingEquipment)) {
        json.startingEquipment.forEach(function(startingEquipment) {
          const key = startingEquipment.slot.toUpperCase().replace(' ', '_')
          builder.startingEquipment(
            constants.SLOT[key],
            startingEquipment.item,
          )
        })
      } else {
        throw new Error('unsupported startingEquipment type')
      }
    }
    if ('blockEquipment' in json) {
      json.blockEquipment.forEach(function(blockedEquipment) {
        const key = blockedEquipment.slot.toUpperCase().replace(' ', '_')
        builder.blockEquipment(
          constants.SLOT[key],
          blockedEquipment.item,
        )
      })
    }
    if ('relicLocations' in json) {
      builder.relicLocations(json.relicLocations)
    }
    if ('preventLeaks' in json) {
      builder.preventLeaks(json.preventLeaks)
    }
    if ('thrustSwordAbility' in json) {
      builder.thrustSwordAbility(json.thrustSwordAbility)
    }
    if ('relicLocationsExtension' in json) {
      builder.relicLocationsExtension(json.relicLocationsExtension)
    }
    if ('lockLocation' in json) {
      json.lockLocation.forEach(function(lockLocation) {
        const locationName = getLocationAlias.call(
          builder,
          lockLocation.location,
        )
        const location = locationFromName(locationName)
        if ('locks' in lockLocation) {
          const locks = locksFromArray.call(builder, lockLocation.locks)
          builder.lockLocation(location, locks)
        }
        if ('block' in lockLocation) {
          let relic
          if (Array.isArray(lockLocation.block)) {
            relic = lockLocation.block.map(function(relic) {
              return relicFromName(getRelicAlias.call(builder, relic)).ability
            })
          } else {
            relic = getRelicAlias.call(builder, lockLocation.block)
            relic = relicFromName(relic).ability
          }
          builder.blockRelic(location, relic)
        }
        if ('escapeRequires' in lockLocation) {
          const escapes = locksFromArray.call(
            builder,
            lockLocation.escapeRequires,
          )
          builder.escapeRequires(location, escapes)
        }
      })
    }
    if ('placeRelic' in json) {
      json.placeRelic.forEach(function(placeRelic) {
        let relic = null
        if (Array.isArray(placeRelic.relic)) {
          relic = placeRelic.relic.map(function(relic) {
            if (relic) {
              return relicFromName(getRelicAlias.call(builder, relic)).ability
            }
            return null
          })
        } else if (placeRelic.relic) {
          relic = getRelicAlias.call(builder, placeRelic.relic)
          relic = relicFromName(relic).ability
        }
        const location = getLocationAlias.call(builder, placeRelic.location)
        builder.placeRelic(locationFromName(location), relic)
      })
    }
    if ('replaceRelic' in json) {
      json.replaceRelic.forEach(function(replaceRelic) {
        const relic = getRelicAlias.call(builder, replaceRelic.relic)
        builder.replaceRelic(
          relicFromName(relic).ability,
          replaceRelic.item,
        )
      })
    }
    if ('goalItem' in json) {
      json.goalItem.forEach(function(goalItem) {
        builder.goalItem(goalItem.item, goalItem.alias)
      })
    }
    if ('complexityGoal' in json) {
      if (json.complexityGoal) {
        const args = [json.complexityGoal.min]
        if ('max' in json.complexityGoal) {
          args.push(json.complexityGoal.max)
        }
        args.push(locksFromArray.call(builder, json.complexityGoal.goals))
        builder.complexityGoal.apply(builder, args)
      } else {
        builder.complexityGoal(false)
      }
    }
    if ('stats' in json) {
      builder.randomizeStats(json.stats)
    }
    if ('itemNameRandoMode' in json) {
      builder.itemNameRandoMode(json.itemNameRandoMode)
    }
    if ('music' in json) {
      builder.randomizeMusic(json.music)
    }
    if ('bossMusicSeparation' in json) {
      builder.bossMusicSeparation(json.bossMusicSeparation)
    }
    if ('turkeyMode' in json) {
      builder.turkeyMode(json.turkeyMode)
    }
    // ############################## Modern Options #########################
    // ############################### For Sorting ###########################
    // ============================= Preset: Boolean =========================
    if ('colorrandoMode' in json) {
      builder.colorrandoMode(json.colorrandoMode)
    }
    if ('magicmaxMode' in json) {
      builder.magicmaxMode(json.magicmaxMode)
    }
    if ('antiFreezeMode' in json) {
      builder.antiFreezeMode(json.antiFreezeMode)
    }
    if ('mypurseMode' in json) {
      builder.mypurseMode(json.mypurseMode)
    }
    if ('iwsMode' in json) {
      builder.iwsMode(json.iwsMode)
    }
    if ('fastwarpMode' in json) {
      builder.fastwarpMode(json.fastwarpMode)
    }
    if ('noprologueMode' in json) {
      builder.noprologueMode(json.noprologueMode)
    }
    if ('unlockedMode' in json) {
      builder.unlockedMode(json.unlockedMode)
    }
    if ('surpriseMode' in json) {
      builder.surpriseMode(json.surpriseMode)
    }
    if ('enemyStatRandoMode' in json) {
      builder.enemyStatRandoMode(json.enemyStatRandoMode)
    }
    if ('elemChaosMode' in json) {
      builder.elemChaosMode(json.elemChaosMode)
    }
    if ('shopPriceRandoMode' in json) {
      builder.shopPriceRandoMode(json.shopPriceRandoMode)
    }
    if ('startRoomRandoMode' in json) {
      builder.startRoomRandoMode(json.startRoomRandoMode)
    }
    if ('startRoomRando2ndMode' in json) {
      builder.startRoomRando2ndMode(json.startRoomRando2ndMode)
    }
    if ('dominoMode' in json) {
      builder.dominoMode(json.dominoMode)
    }
    if ('rlbcMode' in json) {
      builder.rlbcMode(json.rlbcMode)
    }
    if ('immunityPotionMode' in json) {
      builder.immunityPotionMode(json.immunityPotionMode)
    }
    if ('godspeedMode' in json) {
      builder.godspeedMode(json.godspeedMode)
    }
    if ('libraryShortcut' in json) {
      builder.libraryShortcut(json.libraryShortcut)
    }
    if ('singleHitGearMode' in json) {
      builder.singleHitGearMode(json.singleHitGearMode)
    }
    if ('revCastleTeleportRando' in json) {
      builder.revCastleTeleportRando(json.revCastleTeleportRando)
    }
    if ('zeroDollarRelicMode' in json) {
      builder.zeroDollarRelicMode(json.zeroDollarRelicMode)
    }
    if ('openClockStatueMode' in json) {
      builder.openClockStatueMode(json.openClockStatueMode)
    }
    if ('spikeRoomRando' in json) {
      builder.spikeRoomRando(json.spikeRoomRando)
    }
    if ('lycanMode' in json) {
      builder.lycanMode(json.lycanMode)
    }
    if ('warlockMode' in json) {
      builder.warlockMode(json.warlockMode)
    }
    if ('nimbleLiteMode' in json) {
      builder.nimbleLiteMode(json.nimbleLiteMode)
    }
    if ('levelOneMode' in json) {
      builder.levelOneMode(json.levelOneMode)
    }
    if ('instantDeathMode' in json) {
      builder.instantDeathMode(json.instantDeathMode)
    }
    if ('cornucopiaMode' in json) {
      builder.cornucopiaMode(json.cornucopiaMode)
    }
    if ('enhancedWeaponsMode' in json) {
      builder.enhancedWeaponsMode(json.enhancedWeaponsMode)
    }
    if ('gravityBoostMode' in json) {
      builder.gravityBoostMode(json.gravityBoostMode)
    }
    if ('mapRevealMode' in json) {
      builder.mapRevealMode(json.mapRevealMode)
    }
    if ('dashSoundRandoMode' in json) {
      builder.dashSoundRandoMode(json.dashSoundRandoMode)
    }
    // ============================= Preset: Argument =========================
    if ('newGoalsSet' in json) {
      builder.newGoalsSet(json.newGoalsSet)
    }
    if ('startStatRandoMode' in json) {
      builder.startStatRandoMode(json.startStatRandoMode)
    }
    // =========================== Website Only: Boolean ======================
    if ('easyMode' in json) {
      builder.easyMode(json.easyMode)
    }
    if ('fourBeastMode' in json) {
      builder.fourBeastMode(json.fourBeastMode)
    }
    if ('forbRouteShortMode' in json) {
      builder.forbRouteShortMode(json.forbRouteShortMode)
    }
    if ('maxMasaMode' in json) {
      builder.maxMasaMode(json.maxMasaMode)
    }
    if ('trapDoorMode' in json) {
      builder.trapDoorMode(json.trapDoorMode)
    }
    if ('betterCrossMode' in json) {
      builder.betterCrossMode(json.betterCrossMode)
    }
    if ('seasonalPhrasesMode' in json) {
      builder.seasonalPhrasesMode(json.seasonalPhrasesMode)
    }
    // #########################################################################
    // ################################ End Sorting ############################
    if ('writes' in json) {
      let lastAddress = 0
      json.writes.forEach(function(write) {
        let address = lastAddress
        if ('address' in write) {
          address = parseInt(write.address)
        }
        if (!('enabled' in write) || write.enabled) {
          switch (write.type) {
          case 'char':
            lastAddress = builder.writeChar(address, write.value)
            break
          case 'short':
            lastAddress = builder.writeShort(address, write.value)
            break
          case 'word':
            lastAddress = builder.writeWord(address, write.value)
            break
          case 'long':
            lastAddress = builder.writeLong(address, write.value)
            break
          case 'string':
            lastAddress = builder.writeString(address, write.value)
            break
          }
        } else {
          lastAddress = address
        }
      })
    }
    return builder
  }

  PresetBuilder.prototype.zoneAlias = function zoneAlias(what, alias) {
    assert.equal(typeof(what), 'string')
    assert.equal(typeof(alias), 'string')
    this.zoneAliases[alias] = what
  }

  PresetBuilder.prototype.enemyAlias = function enemyAlias(what, alias) {
    assert.equal(typeof(what), 'string')
    assert.equal(typeof(alias), 'string')
    this.enemyAliases[alias] = what
  }

  PresetBuilder.prototype.relicAlias = function relicAlias(what, alias) {
    assert.equal(typeof(what), 'string')
    assert.equal(typeof(alias), 'string')
    this.relicAliases[alias] = what
  }

  PresetBuilder.prototype.locationAlias = function locationAlias(what, alias) {
    assert.equal(typeof(what), 'string')
    assert.equal(typeof(alias), 'string')
    this.locationAliases[alias] = what
  }

  PresetBuilder.prototype.itemAlias = function itemAlias(what, alias) {
    assert.equal(typeof(what) === 'string' || what instanceof Array)
    assert.equal(typeof(alias) === 'string')
    this.itemAliases[alias] = what
  }

  PresetBuilder.prototype.inherits = function inherits(id) {
    let preset
    if (self) {
      const presets = self.sotnRando.presets
      preset = presets.filter(function(preset) {
        return preset.id === id
      }).pop()
    } else {
      preset = require('../build/presets/' + id)
    }
    if ('enemyDrops' in preset) {
      if (typeof(preset.enemyDrops) === 'object') {
        const self = this
        self.drops = new Map()
        if ('blocked' in preset.enemyDrops) {
          self.drops.blocked = new Map()
          const ids = Object.getOwnPropertyNames(preset.enemyDrops.blocked)
          ids.forEach(function(id) {
            let enemy
            if (id === '*') {
              enemy = '*'
            } else if (id === constants.GLOBAL_DROP) {
              enemy = id
            } else {
              enemy = enemyFromIdString(id)
            }
            const dropNames = preset.enemyDrops.blocked[id]
            const drops = dropNames.map(function(name) {
              return items.filter(function(item) {
                return item.name === name
              }).pop()
            })
            self.drops.blocked.set(enemy, drops)
          })
        }
        const ids = Object.getOwnPropertyNames(preset.enemyDrops)
        ids.filter(function(id) {
          return id !== 'blocked'
        }).forEach(function(id) {
          let enemy
          if (id === '*') {
            enemy = '*'
          } else if (id === constants.GLOBAL_DROP) {
            enemy = id
          } else {
            enemy = enemyFromIdString(id)
          }
          const dropNames = preset.enemyDrops[id]
          const drops = dropNames.map(function(name) {
            return items.filter(function(item) {
              return item.name === name
            }).pop()
          })
          self.drops.set(enemy, drops)
        })
      } else {
        this.drops = preset.enemyDrops
      }
    }
    if ('startingEquipment' in preset) {
      if (typeof(preset.startingEquipment) === 'object') {
        const self = this
        self.equipment = {}
        if (preset.startingEquipment.blocked) {
          self.equipment.blocked = {}
          const slots = Object.getOwnPropertyNames(
            preset.startingEquipment.blocked
          )
          slots.forEach(function(slot) {
            self.equipment.blocked[slot] = items.filter(function(item) {
              return item.name === preset.startingEquipment.blocked[slot]
            }).pop()
          })
        }
        const slots = Object.getOwnPropertyNames(preset.startingEquipment)
        slots.filter(function(slot) {
          return slot !== 'blocked'
        }).forEach(function(slot) {
          self.equipment[slot] = preset.startingEquipment[slot].map(
            function(itemName) {
              return items.filter(function(item) {
                return item.name === itemName
              }).pop()
            }
          )
        })
      } else {
        this.equipment = preset.startingEquipment
      }
    }
    if ('prologueRewards' in preset) {
      if (typeof(preset.prologueRewards) === 'object') {
        const self = this
        self.rewards = {}
        if (preset.prologueRewards.blocked) {
          self.rewards.blocked = {}
          const rewards = Object.getOwnPropertyNames(
            preset.prologueRewards.blocked
          )
          rewards.forEach(function(reward) {
            self.rewards.blocked[reward] = items.filter(function(item) {
              return item.name === preset.prologueRewards.blocked[reward]
            }).pop()
          })
        }
        const rewards = Object.getOwnPropertyNames(preset.prologueRewards)
        rewards.filter(function(reward) {
          return reward !== 'blocked'
        }).forEach(function(reward) {
          self.rewards[reward] = items.filter(function(item) {
            return item.name === preset.prologueRewards[reward]
          }).pop()
        })
      } else {
        this.rewards = preset.prologueRewards
      }
    }
    if ('itemLocations' in preset) {
      if (typeof(preset.itemLocations) === 'object') {
        const self = this
        self.items = {}
        const zoneNames = Object.getOwnPropertyNames(preset.itemLocations)
        zoneNames.forEach(function(zoneName) {
          self.items[zoneName] = self.items[zoneName] || new Map()
          const zoneItems = preset.itemLocations[zoneName]
          const itemNames = Object.getOwnPropertyNames(zoneItems)
          itemNames.forEach(function(itemName) {
            let item
            if (itemName === '*') {
              item = '*'
            } else {
              item = items.filter(function(item) {
                return item.name === itemName
              }).pop()
            }
            const indexes = Object.getOwnPropertyNames(zoneItems[itemName])
            indexes.forEach(function(index) {
              const replace = items.filter(function(item) {
                return item.name === zoneItems[itemName][index]
              }).pop()
              const map = self.items[zoneName].get(item) || {}
              map[index] = replace
              self.items[zoneName].set(item, map)
            })
          })
        })
      } else {
        this.items = preset.itemLocations
      }
    }
    if ('relicLocations' in preset) {
      if (typeof(preset.relicLocations) === 'object') {
        const self = this
        self.locations = {}
        if ('extension' in preset.relicLocations) {
          self.extension = preset.relicLocations.extension
        } else {
          delete self.extension
        }
        if ('leakPrevention' in preset.relicLocations) {
          self.leakPrevention = preset.relicLocations.leakPrevention
        }
        if ('thrustSwordAbility' in preset.relicLocations) {
          self.thrustSword = preset.relicLocations.thrustSwordAbility
        }
        if ('placed' in preset.relicLocations) {
          self.locations.placed = clone(preset.relicLocations.placed)
        }
        if ('replaced' in preset.relicLocations) {
          self.locations.replaced = clone(preset.relicLocations.replaced)
        }
        if ('blocked' in preset.relicLocations) {
          self.locations.blocked = clone(preset.relicLocations.blocked)
        }
        if ('goalItems' in preset.relicLocations) {
          self.locations.goalItems = clone(preset.relicLocations.goalItems)
        }
        const locations = Object.getOwnPropertyNames(preset.relicLocations)
        locations.filter(function(location) {
          return [
            'extension',
            'leakPrevention',
            'thrustSwordAbility',
            'placed',
            'replaced',
            'blocked',
            'goalItems',
          ].indexOf(location) === -1
        }).forEach(function(location) {
          if ((/^[0-9]+(-[0-9]+)?$/).test(location)) {
            self.goal = preset.relicLocations[location].map(function(lock) {
              return new Set(lock)
            })
            const parts = location.split('-')
            self.target = {
              min: parseInt(parts[0]),
            }
            if (parts.length === 2) {
              self.target.max = parseInt(parts[1])
            }
          } else {
            // Break the lock into access locks and escape requirements.
            const locks = self.locations[location] || []
            const escape = self.escapes[location] || []
            preset.relicLocations[location].forEach(function(lock) {
              if (lock[0] === '+') {
                escape.push(new Set(lock.slice(1)))
              } else {
                locks.push(new Set(lock))
              }
            })
            self.locations[location] = locks
            self.escapes[location] = escape
          }
        })
      } else {
        this.locations = preset.relicLocations
      }
    }
    if ('stats' in preset) {
      this.stats = preset.stats
    }
    if ('itemNameRandoMode' in preset) {
      this.itemnamerando = preset.itemNameRandoMode
    }
    if ('music' in preset) {
      this.music = preset.music
    }
    if ('bossMusicSeparation' in preset) {
      this.bossMusic = preset.bossMusicSeparation
    }
    if ('turkeyMode' in preset) {
      this.turkey = preset.turkeyMode
    }
    // ############################### Modern Options ##########################
    // ################################ For Sorting ############################
    // ============================== Preset: Boolean ==========================
    if ('colorrandoMode' in preset) {
      this.colorrando = preset.colorrandoMode
    }
    if ('magicmaxMode' in preset) {
      this.magicmax = preset.magicmaxMode
    }
    if ('antiFreezeMode' in preset) {
      this.antifreeze = preset.antiFreezeMode
    }
    if ('mypurseMode' in preset) {
      this.mypurse = preset.mypurseMode
    }
    if ('iwsMode' in preset) {
      this.iws = preset.iwsMode
    }
    if ('fastwarpMode' in preset) {
      this.fastwarp = preset.fastwarpMode
    }
    if ('noprologueMode' in preset) {
      this.noprologue = preset.noprologueMode
    }
    if ('unlockedMode' in preset) {
      this.unlocked = preset.unlockedMode
    }
    if ('surpriseMode' in preset) {
      this.surprise = preset.surpriseMode
    }
    if ('enemyStatRandoMode' in preset) {
      this.enemyStatRando = preset.enemyStatRandoMode
    }
    if ('elemChaosMode' in preset) {
      this.elemChaos = preset.elemChaosMode
    }
    if ('shopPriceRandoMode' in preset) {
      this.shopPriceRando = preset.shopPriceRandoMode
    }
    if ('startRoomRandoMode' in preset) {
      this.startRoomRando = preset.startRoomRandoMode
    }
    if ('startRoomRando2ndMode' in preset) {
      this.startRoomRando2nd = preset.startRoomRando2ndMode
    }
    if ('dominoMode' in preset) {
      this.domino = preset.dominoMode
    }
    if ('rlbcMode' in preset) {
      this.rlbc = preset.rlbcMode
    }
    if ('immunityPotionMode' in preset) {
      this.immunityPotion = preset.immunityPotionMode
    }
    if ('godspeedMode' in preset) {
      this.godspeed = preset.godspeedMode
    }
    if ('libraryShortcut' in preset) {
      this.libShort = preset.libraryShortcut
    }
    if ('singleHitGearMode' in preset) {
      this.singleHitGear = preset.singleHitGearMode
    }
    if ('revCastleTeleportRando' in preset) {
      this.revCastleTeleport = preset.revCastleTeleportRando
    }
    if ('zeroDollarRelicMode' in preset) {
      this.zeroDollarRelic = preset.zeroDollarRelicMode
    }
    if ('openClockStatueMode' in preset) {
      this.openClockStatue = preset.openClockStatueMode
    }
    if ('spikeRoomRando' in preset) {
      this.spikeRoom = preset.spikeRoomRando
    }
    if ('lycanMode' in preset) {
      this.lycan = preset.lycanMode
    }
    if ('warlockMode' in preset) {
      this.warlock = preset.warlockMode
    }
    if ('nimbleLiteMode' in preset) {
      this.nimbleLite = preset.nimbleLiteMode
    }
    if ('levelOneMode' in preset) {
      this.levelOne = preset.levelOneMode
    }
    if ('instantDeathMode' in preset) {
      this.instantDeath = preset.instantDeathMode
    }
    if ('cornucopiaMode' in preset) {
      this.cornucopia = preset.cornucopiaMode
    }
    if ('enhancedWeaponsMode' in preset) {
      this.enhancedWeapons = preset.enhancedWeaponsMode
    }
    if ('gravityBoostMode' in preset) {
      this.gravityBoost = preset.gravityBoost
    }
    if ('mapRevealMode' in preset) {
      this.mapReveal = preset.mapReveal
    }
    if ('dashSoundRandoMode' in preset) {
      this.dashSoundRando = preset.dashSoundRando
    }
    // ============================= Preset: Argument =========================
    if ('newGoalsSet' in preset) {
      this.newGoals = preset.newGoalsSet
    }
    if ('startStatRandoMode' in preset) {
      this.startStatRando = preset.startStatRandoMode
    }
    // =========================== Website Only: Boolean ======================
    if ('easyMode' in preset) {
      this.easy = preset.easyMode
    }
    if ('fourBeastMode' in preset) {
      this.fourBeast = preset.fourBeastMode
    }
    if ('forbRouteShortMode' in preset) {
      this.forbRouteShort = preset.forbRouteShortMode
    }
    if ('maxMasaMode' in preset) {
      this.maxMasa = preset.maxMasaMode
    }
    if ('trapDoorMode' in preset) {
      this.trapDoor = preset.trapDoorMode
    }
    if ('betterCrossMode' in preset) {
      this.betterCross = preset.betterCrossMode
    }
    if ('seasonalPhrasesMode' in preset) {
      this.seasonalPhrases = preset.seasonalPhrasesMode
    }
    // #########################################################################
    // ################################ End Sorting ############################
    if ('writes' in preset) {
      this.writes = this.writes || []
      this.writes.push.apply(this.writes, preset.writes)
    }
  }

  PresetBuilder.prototype.enemyDrops =
    function enemyDrops(enemyName, level, commonDropName, rareDropName) {
      if (typeof(enemyName) === 'boolean') {
        this.drops = enemyName
      } else {
        enemyName = getEnemyAlias.call(this, enemyName)
        commonDropName = getItemAlias.call(this, commonDropName)
        rareDropName = getItemAlias.call(this, rareDropName)
        const args = Array.prototype.slice.call(arguments)
        if (typeof(this.drops) !== 'object') {
          this.drops = new Map()
        }
        let enemy
        if (enemyName === constants.GLOBAL_DROP) {
          enemy = enemyName
        } else if (enemyName === 'Librarian') {
          enemy = 'Librarian'
        } else {
          if (typeof(level) !== 'number') {
            rareDropName = commonDropName
            commonDropName = level
            level = undefined
          } else {
            args.splice(1, 1)
          }
          if (enemyName === '*') {
            enemy = '*'
          } else {
            const enemiesDrops = enemies.enemiesDrops
            enemy = enemiesDrops.filter(function(enemy) {
              if (enemy.name === enemyName) {
                if (typeof(level) !== 'undefined') {
                  return enemy.level === level
                }
                return true
              }
            }).pop()
            assert(enemy, 'Unknown enemy: ' + enemyName)
          }
        }
        const dropNames = args.slice(1)
        const drops = dropNames.map(function(dropName) {
          if (dropName) {
            const item = items.filter(function(item) {
              return item.name === dropName
            }).pop()
            assert(item, 'Unknown item: ' + dropName)
            return item
          }
        })
        this.drops.set(enemy, drops)
      }
    }

  PresetBuilder.prototype.blockDrops =
    function blockDrops(enemyName, level, drops) {
      enemyName = getEnemyAlias.call(this, enemyName)
      let enemy
      if (enemyName === constants.GLOBAL_DROP) {
        enemy = enemyName
      } else if (enemyName === 'Librarian') {
        enemy = 'Librarian'
      } else {
        if (typeof(level) !== 'number') {
          drops = level
          level = undefined
        }
        if (enemyName === '*') {
          enemy = '*'
        } else {
          const enemiesDrops = enemies.enemiesDrops
          enemy = enemiesDrops.filter(function(enemy) {
            if (enemy.name === enemyName) {
              if (typeof(level) !== 'undefined') {
                return enemy.level === level
              }
              return true
            }
          }).pop()
          assert(enemy, 'Unknown enemy: ' + enemyName)
        }
      }
      if (!Array.isArray(drops)) {
        drops = [drops]
      }
      const self = this
      drops = drops.map(function(drop) {
        return getItemAlias.call(self, drop)
      })
      drops = drops.map(function(dropName) {
        if (dropName) {
          const item = items.filter(function(item) {
            return item.name === dropName
          }).pop()
          assert(item, 'Unknown item: ' + dropName)
          return item
        }
      })
      if (typeof(this.drops) !== 'object') {
        this.drops = new Map()
      }
      this.drops.blocked = this.drops.blocked || new Map()
      this.drops.blocked.set(enemy, drops)
    }

  PresetBuilder.prototype.startingEquipment =
    function startingEquipment(slot, itemNames) {
      assert.oneOf(slot, [
        true,
        false,
        constants.SLOT.RIGHT_HAND,
        constants.SLOT.LEFT_HAND,
        constants.SLOT.HEAD,
        constants.SLOT.BODY,
        constants.SLOT.CLOAK,
        constants.SLOT.OTHER,
        constants.SLOT.AXEARMOR,
        constants.SLOT.LUCK_MODE,
      ])
      if (typeof(slot) === 'boolean') {
        this.equipment = slot
      } else {
        if (!Array.isArray(itemNames)) {
          itemNames = [itemNames]
        }
        const self = this
        itemNames = itemNames.map(function(name) {
          return getItemAlias.call(self, name)
        })
        if (typeof(this.equipment) !== 'object') {
          this.equipment = {}
        }
        this.equipment[slot] = this.equipment[slot] || []
        itemNames.forEach(function(itemName) {
          let item
          if (itemName) {
            item = items.filter(function(item) {
              return item.name === itemName
            }).pop()
            assert(item, 'Unknown item: ' + itemName)
            switch (slot) {
            case constants.SLOT.RIGHT_HAND:
              assert.oneOf(item.type, [
                constants.TYPE.WEAPON1,
                constants.TYPE.WEAPON2,
                constants.TYPE.SHIELD,
                constants.TYPE.USABLE,
              ])
              if (self.equipment[constants.SLOT.LEFT_HAND]) {
                self.equipment[constants.SLOT.LEFT_HAND].forEach(
                  function(eq) {
                    assert.notEqual(
                      eq.type,
                      constants.TYPE.WEAPON2,
                      'Cannot equipment ' + eq.name + ' and ' + item.name
                    )
                  }
                )
              }
              break
            case constants.SLOT.LEFT_HAND:
              assert.oneOf(item.type, [
                constants.TYPE.WEAPON1,
                constants.TYPE.SHIELD,
                constants.TYPE.USABLE,
              ])
              if (self.equipment[constants.SLOT.RIGHT_HAND]) {
                self.equipment[constants.SLOT.RIGHT_HAND].forEach(
                  function(eq) {
                    assert.notEqual(
                      eq.type,
                      constants.TYPE.WEAPON2,
                      'Cannot equipment ' + eq.name + ' and ' + item.name
                    )
                  }
                )
              }
              break
            case constants.SLOT.HEAD:
              assert.equal(item.type, constants.TYPE.HELMET,
                           'Cannot equip ' + item.name + ' on head')
              break
            case constants.SLOT.BODY:
              assert.equal(item.type, constants.TYPE.ARMOR,
                           'Cannot equip ' + item.name + ' on body')
              break
            case constants.SLOT.CLOAK:
              assert.equal(item.type, constants.TYPE.CLOAK,
                           'Cannot equip ' + item.name + ' as cloak')
              break
            case constants.SLOT.OTHER:
              assert.equal(item.type, constants.TYPE.ACCESSORY,
                           'Cannot equip ' + item.name + ' as other')
              break
            case constants.SLOT.AXEARMOR:
              assert.equal(item.type, constants.TYPE.ARMOR,
                           'Cannot equip ' + item.name + ' as armor')
              break
            case constants.SLOT.LUCK_MODE:
              assert.equal(item.type, constants.TYPE.ACCESSORY,
                           'Cannot equip ' + item.name + ' as other')
              break
            }
          }
          self.equipment[slot].push(item)
        })
      }
    }

  PresetBuilder.prototype.blockEquipment =
    function blockEquipment(slot, itemNames) {
      assert.oneOf(slot, [
        true,
        false,
        constants.SLOT.RIGHT_HAND,
        constants.SLOT.LEFT_HAND,
        constants.SLOT.HEAD,
        constants.SLOT.BODY,
        constants.SLOT.CLOAK,
        constants.SLOT.OTHER,
        constants.SLOT.AXEARMOR,
        constants.SLOT.LUCK_MODE,
      ])
      if (!Array.isArray(itemNames)) {
        itemNames = [itemNames]
      }
      const self = this
      itemNames = itemNames.map(function(name) {
        return getItemAlias.call(self, name)
      })
      if (typeof(this.equipment) !== 'object') {
        this.equipment = {}
      }
      this.equipment.blocked = this.equipment.blocked || {}
      this.equipment.blocked[slot] = this.equipment.blocked[slot] || []
      itemNames.forEach(function(itemName) {
        let item
        if (itemName) {
          item = items.filter(function(item) {
            return item.name === itemName
          }).pop()
          assert(item, 'Unknown item: ' + itemName)
          switch (slot) {
          case constants.SLOT.RIGHT_HAND:
            assert.oneOf(item.type, [
              constants.TYPE.WEAPON1,
              constants.TYPE.WEAPON2,
              constants.TYPE.SHIELD,
              constants.TYPE.USABLE,
            ])
            if (self.equipment[constants.SLOT.LEFT_HAND]) {
              self.equipment[constants.SLOT.LEFT_HAND].forEach(
                function(eq) {
                  assert.notEqual(
                    eq.type,
                    constants.TYPE.WEAPON2,
                    'Cannot equipment ' + eq.name + ' and ' + item.name
                  )
                }
              )
            }
            break
          case constants.SLOT.LEFT_HAND:
            assert.oneOf(item.type, [
              constants.TYPE.WEAPON1,
              constants.TYPE.SHIELD,
              constants.TYPE.USABLE,
            ])
            if (self.equipment[constants.SLOT.RIGHT_HAND]) {
              self.equipment[constants.SLOT.RIGHT_HAND].forEach(
                function(eq) {
                  assert.notEqual(
                    eq.type,
                    constants.TYPE.WEAPON2,
                    'Cannot equipment ' + eq.name + ' and ' + item.name
                  )
                }
              )
            }
            break
          case constants.SLOT.HEAD:
            assert.equal(item.type, constants.TYPE.HELMET,
                         'Cannot equip ' + item.name + ' on head')
            break
          case constants.SLOT.BODY:
            assert.equal(item.type, constants.TYPE.ARMOR,
                         'Cannot equip ' + item.name + ' on body')
            break
          case constants.SLOT.CLOAK:
            assert.equal(item.type, constants.TYPE.CLOAK,
                         'Cannot equip ' + item.name + ' as cloak')
            break
          case constants.SLOT.OTHER:
            assert.equal(item.type, constants.TYPE.ACCESSORY,
                         'Cannot equip ' + item.name + ' as other')
            break
          case constants.SLOT.AXEARMOR:
            assert.equal(item.type, constants.TYPE.ARMOR,
                         'Cannot equip ' + item.name + ' as armor')
            break
          case constants.SLOT.LUCK_MODE:
            assert.equal(item.type, constants.TYPE.ACCESSORY,
                         'Cannot equip ' + item.name + ' as other')
            break
          }
        }
        self.equipment.blocked[slot].push(item)
      })
    }

  PresetBuilder.prototype.itemLocations =
    function itemLocations(zoneId, itemName, number, replaceNames) {
      if (typeof(zoneId) === 'boolean') {
        this.items = zoneId
      } else {
        if (typeof(number) === 'string') {
          replaceNames = number
          number = 1
        }
        if (typeof(replaceNames) === 'string') {
          replaceNames = [replaceNames]
        }
        itemName = getItemAlias.call(this, itemName)
        const self = this
        replaceNames = replaceNames.map(function(name) {
          return getItemAlias.call(self, name)
        })
        assert(typeof(number) === 'number', 'Unknown item number: ' + number)
        const index = number - 1
        const zones = ['*'].concat(constants.zoneNames.map(function(zoneName) {
          return constants.ZONE[zoneName]
        }))
        assert.oneOf(zoneId, zones, 'Unknown zone: ' + zoneId)
        let zoneName
        if (zoneId === '*') {
          zoneName = '*'
        } else {
          zoneName = constants.zoneNames[zoneId]
        }
        let item
        if (itemName === '*') {
          item = '*'
        } else {
          item = items.filter(function(item) {
            return item.name === itemName
          })[0]
          assert(item, 'Unknown item: ' + itemName)
          const tiles = (item.tiles || []).filter(function(tile) {
            return 'zones' in tile && tile.zones.indexOf(zoneId) !== -1
          })
          assert(tiles[index], 'Unknown item tile: ' + itemName + ' ' + number)
        }
        if (typeof(this.items) !== 'object') {
          this.items = {}
        }
        this.items[zoneName] = this.items[zoneName] || new Map()
        const map = this.items[zoneName].get(item) || {}
        map[number - 1] = map[number - 1] || []
        const replaceFunc = function(replaceName) {
          const replace = items.filter(function(item) {
            return item.name === replaceName
          })[0]
          assert(replace, 'Unknown item: ' + replaceName)
          map[number - 1].push(replace)
        }
        replaceNames.forEach(function(name) {
          if(name instanceof Array) {
            name.forEach(replaceFunc)
          } else {
            replaceFunc(name)
          }
        })
        this.items[zoneName].set(item, map)
      }
    }

  // Block an item from a tile.
  PresetBuilder.prototype.blockItem =
    function blockItem(zoneId, itemName, number, replaceNames) {
      if (typeof(number) !== 'number') {
        replaceNames = number
        number = 1
      }
      if (!Array.isArray(replaceNames)) {
        replaceNames = [replaceNames]
      }
      itemName = getItemAlias.call(this, itemName)
      const self = this
      replaceNames = replaceNames.map(function(name) {
        return getItemAlias.call(self, name)
      })
      assert(typeof(number) === 'number', 'Unknown item number: ' + number)
      const index = number - 1
      const zones = ['*'].concat(constants.zoneNames.map(function(zoneName) {
        return constants.ZONE[zoneName]
      }))
      assert.oneOf(zoneId, zones, 'Unknown zone: ' + zoneId)
      let zoneName
      if (zoneId === '*') {
        zoneName = '*'
      } else {
        zoneName = constants.zoneNames[zoneId]
      }
      let item
      if (itemName === '*') {
        item = '*'
      } else {
        item = items.filter(function(item) {
          return item.name === itemName
        })[0]
        assert(item, 'Unknown item: ' + itemName)
        const tiles = (item.tiles || []).filter(function(tile) {
          return 'zones' in tile && tile.zones.indexOf(zoneId) !== -1
        })
        assert(tiles[index], 'Unknown item tile: ' + itemName + ' ' + number)
      }
      if (typeof(this.items) !== 'object') {
        this.items = {}
      }
      this.items.blocked = this.items.blocked || {}
      this.items.blocked[zoneName] = this.items.blocked[zoneName] || new Map()
      const map = this.items.blocked[zoneName].get(item) || {}
      map[number - 1] = map[number - 1] || []
      replaceNames.forEach(function(replaceName) {
        const replace = items.filter(function(item) {
          return item.name === replaceName
        })[0]
        assert(replace, 'Unknown item: ' + replaceName)
        map[number - 1].push(replace)
      })
      this.items.blocked[zoneName].set(item, map)
    }

  const rewardsMap = {
    'Heart Refresh': 'h',
    'Neutron bomb': 'n',
    'Potion': 'p',
  }

  PresetBuilder.prototype.prologueRewards =
    function prologueRewards(itemName, replaceNames) {
      if (typeof(itemName) === 'boolean') {
        this.rewards = itemName
      } else {
        itemName = getItemAlias.call(this, itemName)
        if (!Array.isArray(replaceNames)) {
          replaceNames = [replaceNames]
        }
        const self = this
        replaceNames = replaceNames.map(function(name) {
          return getItemAlias.call(self, name)
        })
        assert.oneOf(itemName, Object.getOwnPropertyNames(rewardsMap),
                     'Unknown reward item: ' + itemName)
        if (typeof(this.rewards) !== 'object') {
          this.rewards = {}
        }
        this.rewards[rewardsMap[itemName]] =
          this.rewards[rewardsMap[itemName]] || []
        replaceNames.forEach(function(replaceName) {
          const replace = items.filter(function(item) {
            return item.name === replaceName
          })[0]
          self.rewards[rewardsMap[itemName]].push(replace)
        })
      }
    }

  // Block an item from being a reward.
  PresetBuilder.prototype.blockReward =
    function blockReward(itemName, blocked) {
      assert.equal(typeof(itemName), 'string')
      if (Array.isArray(blocked)) {
        blocked.forEach(function(itemName) {
          if (itemName) {
            assert.equal(typeof(itemName), 'string')
          }
        })
      } else if (blocked) {
        assert.equal(typeof(blocked), 'string')
      }
      if (!Array.isArray(blocked)) {
        blocked = [blocked]
      }
      const self = this
      blocked = blocked.map(function(name) {
        return getItemAlias.call(self, name)
      })
      assert.oneOf(itemName, Object.getOwnPropertyNames(rewardsMap),
                   'Unknown reward item: ' + itemName)
      if (typeof(this.rewards) !== 'object') {
        this.rewards = {}
      }
      this.rewards.blocked = this.rewards.blocked || {}
      this.rewards.blocked[rewardsMap[itemName]] =
        this.rewards.blocked[rewardsMap[itemName]] || []
      blocked.forEach(function(replaceName) {
        const replace = items.filter(function(item) {
          return item.name === replaceName
        })[0]
        self.rewards.blocked[rewardsMap[itemName]].push(replace)
      })
    }

  // Lock relic location behind abilities.
  PresetBuilder.prototype.lockLocation = function lockLocation(where, what) {
    if (typeof(this.locations) !== 'object') {
      this.locations = {}
    }
    this.locations[where] = what.map(function(lock) {
      return new Set(lock)
    })
  }

  // Block a relic from appearing at a location.
  PresetBuilder.prototype.blockRelic = function blockRelic(where, what) {
    assert.equal(typeof(where), 'string')
    if (Array.isArray(what)) {
      what.forEach(function(relic) {
        if (relic) {
          assert.equal(typeof(relic), 'string')
        }
      })
    } else if (what) {
      assert.equal(typeof(what), 'string')
    }
    if (!Array.isArray(what)) {
      what = [what]
    }
    if (typeof(this.locations) !== 'object') {
      this.locations = {}
    }
    this.locations.blocked = this.locations.blocked || {}
    this.locations.blocked[where] = what
  }

  // Ensure that a location grants abilities, or that access to that location
  // is only granted by obtaining abilities.
  PresetBuilder.prototype.escapeRequires =
    function escapeRequires(where, what) {
      if (typeof(this.locations) !== 'object') {
        this.locations = {}
      }
      this.escapes[where] = what.map(function(lock) {
        return new Set(lock)
      })
    }

  // Place a relic at a location.
  PresetBuilder.prototype.placeRelic = function placeRelic(where, what) {
    assert.equal(typeof(where), 'string')
    if (Array.isArray(what)) {
      what.forEach(function(relic) {
        if (relic) {
          assert.equal(typeof(relic), 'string')
        }
      })
    } else if (what) {
      assert.equal(typeof(what), 'string')
    }
    if (!Array.isArray(what)) {
      what = [what]
    }
    if (typeof(this.locations) !== 'object') {
      this.locations = {}
    }
    this.locations.placed = this.locations.placed || {}
    this.locations.placed[where] = what
  }

  // Replace a relic with an item.
  PresetBuilder.prototype.replaceRelic = function replaceRelic(relic, item) {
    assert.equal(typeof(relic), 'string')
    assert.equal(typeof(item), 'string')
    this.locations.replaced = this.locations.replaced || {}
    this.locations.replaced[relic] = getItemAlias.call(this, item)
  }

  // Place an item at a relic location as a goal item.
  PresetBuilder.prototype.goalItem = function goalItem(itemName, alias) {
    assert.equal(typeof(itemName), 'string')
    if (typeof(this.locations) !== 'object') {
      this.locations = {}
    }
    this.locations.goalItems = this.locations.goalItems || []
    this.locations.goalItems.push({
      item: getItemAlias.call(this, itemName),
      alias: alias,
    })
  }

  // Enable/disable relic location randomization.
  PresetBuilder.prototype.relicLocations = function relicLocations(enabled) {
    assert.equal(typeof(enabled), 'boolean')
    this.locations = enabled
  }

  // Enable/disable progression item leak prevention.
  PresetBuilder.prototype.preventLeaks =
    function preventLeaks(enabled) {
      assert.equal(typeof(enabled), 'boolean')
      this.leakPrevention = enabled
    }

  // Enable/disable thrust sword ability.
  PresetBuilder.prototype.thrustSwordAbility =
    function thrustSwordAbility(enabled) {
      assert.equal(typeof(enabled), 'boolean')
      this.thrustSword = enabled
    }

  // Set complexity target.
  PresetBuilder.prototype.complexityGoal =
    function goal(complexityMin, complexityMax, goal) {
      if (arguments.length === 1 && typeof(complexityMin) !== 'number') {
        delete this.goal
        delete this.target
      } else {
        assert(
          typeof(complexityMin) === 'number',
          'expected complexityMin to be a number'
        )
        if (Array.isArray(complexityMax)) {
          goal = complexityMax
          complexityMax = undefined
        } else {
          assert(
            typeof(complexityMax) === 'number',
            'expected complexityMax to be a number'
          )
        }
        assert(goal.every(function(lock) {
          return typeof(lock) === 'string'
        }), 'expected goal to be an array of strings')
        assert(Array.isArray(goal), 'expected goal to be an array of strings')
        this.goal = goal.map(function(lock) {
          return new Set(lock)
        })
        this.target = {
          min: complexityMin,
        }
        if (typeof(complexityMax) !== 'undefined') {
          this.target.max = complexityMax
        }
      }
    }

  // Enable relic locations.
  PresetBuilder.prototype.relicLocationsExtension =
    function relicLocationsExtension(extension) {
      assert.oneOf(typeof(extension), ['boolean', 'string'])
      this.extension = extension
    }

  // Enable stat randomization.
  PresetBuilder.prototype.randomizeStats = function randomizeStats(enabled) {
    this.stats = enabled
  }

  // Enable Item Name Rando - MottZilla
  PresetBuilder.prototype.itemNameRandoMode = function itemNameRandoMode(enabled) {
    this.itemnamerando = enabled
  }

  // Enable music randomization.
  PresetBuilder.prototype.randomizeMusic = function randomizeMusic(enabled) {
    this.music = enabled
  }

  // Enable turkey mode.
  PresetBuilder.prototype.turkeyMode = function turkeyMode(enabled) {
    this.turkey = enabled
  }

  // ############################### Modern Options ##########################
  // ################################ For Sorting ############################
  // ============================== Preset: Boolean ==========================
  
  // Enable Color Palette Randomization
  PresetBuilder.prototype.colorrandoMode = function colorrandoMode(enabled) {
    this.colorrando = enabled
  }

  // Enable Magic Max replacing Heart Max
  PresetBuilder.prototype.magicmaxMode = function magicmaxMode(enabled) {
    this.magicmax = enabled
  }

  // remove screen freezes from level up, relic, vessel. & MottZilla
  PresetBuilder.prototype.antiFreezeMode = function antiFreezeMode(enabled) {
    this.antifreeze = enabled
  }

  // Prevent Death from stealing equipment
  PresetBuilder.prototype.mypurseMode = function mypurseMode(enabled) {
    this.mypurse = enabled
  }

  // Enable Infinite Wing Smash
  PresetBuilder.prototype.iwsMode = function iwsMode(enabled) {
    this.iws = enabled
  }

  // Enable Faster Warps
  PresetBuilder.prototype.fastwarpMode = function fastwarpMode(enabled) {
    this.fastwarp = enabled
  }

  // Enable Prologue Skip
  PresetBuilder.prototype.noprologueMode = function noprologueMode(enabled) {
    this.noprologue = enabled
  }

  // Enable Unlocked
  PresetBuilder.prototype.unlockedMode = function unlockedMode(enabled) {
    this.unlocked = enabled
  }

  // Enable Surprise
  PresetBuilder.prototype.surpriseMode = function surpriseMode(enabled) {
    this.surprise = enabled
  }

  // Enable Enemy Stat Rando
  PresetBuilder.prototype.enemyStatRandoMode =
    function enemyStatRandoMode(enabled) {
      this.enemyStatRando = enabled
    }
  
  // Enable Elemental Chaos
  PresetBuilder.prototype.elemChaosMode = function elemChaosMode(enabled) {
    this.elemChaos = enabled
  }

  // Enable Shop Price Rando
  PresetBuilder.prototype.shopPriceRandoMode =
    function shopPriceRandoMode(enabled) {
      this.shopPriceRando = enabled
    }

  // Enable Starting Room Rando
  PresetBuilder.prototype.startRoomRandoMode =
    function startRoomRandoMode(enabled) {
      this.startRoomRando = enabled
    }

  // Enable Starting Room Rando 2nd - MottZilla
  PresetBuilder.prototype.startRoomRando2ndMode =
    function startRoomRando2ndMode(enabled) {
      this.startRoomRando2nd = enabled
    }

  // Enable Guaranteed Drops
  PresetBuilder.prototype.dominoMode = function dominoMode(enabled) {
    this.domino = enabled
  }

  // Enable Reverse Library Cards
  PresetBuilder.prototype.rlbcMode = function rlbcMode(enabled) {
    this.rlbc = enabled
  }

  // Enable Immunity Potions
  PresetBuilder.prototype.immunityPotionMode =
    function immunityPotionMode(enabled) {
      this.immunityPotion = enabled
    }

  // Enable Godspeed Shoes
  PresetBuilder.prototype.godspeedMode = function godspeedMode(enabled) {
    this.godspeed = enabled
  }

  // Enable Library Shortcut
  PresetBuilder.prototype.libraryShortcut = function libraryShortcut(enabled) {
    this.libShort = enabled
  }

  // Enable Single-Hit Gears
  PresetBuilder.prototype.singleHitGearMode =
    function singleHitGearMode(enabled) {
      this.singleHitGear = enabled
    }

  // Enable Reverse Castle Teleporter Randomization
  PresetBuilder.prototype.revCastleTeleportRando =
    function revCastleTeleportRando(enabled) {
      this.revCastleTeleport = enabled
    }

  // Enable Free Relics in the Library
  PresetBuilder.prototype.zeroDollarRelicMode =
    function zeroDollarRelicMode(enabled) {
      this.zeroDollarRelic = enabled
    }

  // Enable Clock Roomk Statue Opening
  PresetBuilder.prototype.openClockStatueMode =
    function openClockStatueMode(enabled) {
      this.openClockStatue = enabled
    }
  
  // Enable Spike Room Randomizer
  PresetBuilder.prototype.spikeRoomRando =
    function spikeRoomRando(enabled) {
      this.spikeRoom = enabled
    }
  
  // Enable Lycanthrope Mode
  PresetBuilder.prototype.lycanMode =
    function lycanMode(enabled) {
      this.lycan = enabled
    }
  
  PresetBuilder.prototype.warlockMode =
    function warlockMode(enabled) {
      this.warlock = enabled
    }
  
  PresetBuilder.prototype.nimbleLiteMode =
    function nimbleLiteMode(enabled) {
      this.nimbleLite = enabled
    }
  
  PresetBuilder.prototype.levelOneMode =
    function levelOneMode(enabled) {
      this.levelOne = enabled
    }
  
  PresetBuilder.prototype.instantDeathMode =
    function instantDeathMode(enabled) {
      this.instantDeath = enabled
    }
  
  PresetBuilder.prototype.cornucopiaMode =
    function cornucopiaMode(enabled) {
      this.cornucopia = enabled
    }
  
  PresetBuilder.prototype.enhancedWeaponsMode =
    function enhancedWeaponsMode(enabled) {
      this.enhancedWeapons = enabled
    }
  
  PresetBuilder.prototype.gravityBoostMode =
    function gravityBoostMode(enabled) {
      this.gravityBoost = enabled
    }
  
  PresetBuilder.prototype.mapRevealMode =
    function mapRevealMode(enabled) {
      this.mapReveal = enabled
    }
  
  PresetBuilder.prototype.dashSoundRandoMode =
    function dashSoundRandoMode(enabled) {
      this.dashSoundRando = enabled
    }
  
  // ============================== Preset: Argument ==========================
  
  // Assign New Goals
  PresetBuilder.prototype.newGoalsSet = function newGoalsSet(nGoals) {
    assert.oneOf(typeof(nGoals), ['boolean', 'string'])
    this.newGoals = nGoals
  }

  // Enable Starting Stat Randomizer
  PresetBuilder.prototype.startStatRandoMode =
    function startStatRandoMode(ssMax) {
      assert.oneOf(typeof(ssMax), ['boolean', 'number'])
      this.startStatRando = ssMax
    }

  // Write a character.
  PresetBuilder.prototype.writeChar = function writeChar(address, value) {
    let valueCheck
    valueCheck = String(value)
    if (value !== 'random' && value !== 'random1' && value !== 'random3' && value !== 'random10' && value !== 'random99' && !valueCheck.includes('randomHexChar')) {
      value = parseInt(value)
    }
    this.writes = this.writes || []
    this.writes.push({
      type: 'char',
      address: address,
      value: value,
    })
    // Step adddress.
    address = address + 1
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  // Write a short.
  PresetBuilder.prototype.writeShort = function writeShort(address, value) {
    if (value !== 'random' && value !== 'randomRelic') {
      value = parseInt(value)
    }
    this.writes = this.writes || []
    this.writes.push({
      type: 'short',
      address: address,
      value: value,
    })
    // Step adddress.
    address = address + 2
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  // Write a word.
  PresetBuilder.prototype.writeWord = function writeWord(address, value) {
    if (value !== 'random') {
      value = parseInt(value)
    }
    this.writes = this.writes || []
    this.writes.push({
      type: 'word',
      address: address,
      value: value,
    })
    // Step adddress.
    address = address + 4
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  // Write a long.
  PresetBuilder.prototype.writeLong = function writeLong(address, value) {
    this.writes = this.writes || []
    this.writes.push({
      type: 'long',
      address: address,
      value: value,
    })
    // Step adddress.
    address = address + 8
    // Then check if new address is beyond User Data section.
    if (Math.floor(address % 2352) > 2071) {
      // If beyond user data section then return the beginning
      // of the next sector's user data section. - MottZilla
      address = ( Math.floor(address / 2352) * 2352) + 2376
    }
    return address
  }

  // Write a string.
  PresetBuilder.prototype.writeString = function writeString(address, value) {
    if (typeof(value) === 'string') {
      const hexBytes = value.split(/([a-fA-F0-9]{2})/g)
      value = hexBytes.reduce(function(bytes, byteValue) {
        if (byteValue.length) {
          bytes.push(parseInt(byteValue, 16))
        }
        return bytes
      }, [])
    }
    this.writes = this.writes || []
    this.writes.push({
      type: 'string',
      address: address,
      value: value,
    })
    return address + value.length
  }

  // Create a preset from the current configuration.
  PresetBuilder.prototype.build = function build() {
    const self = this
    let drops = self.drops
    if (typeof(drops) === 'object') {
      drops = {}
      if (self.drops.blocked) {
        drops.blocked = {}
        Array.from(self.drops.blocked.keys()).forEach(function(enemy) {
          let enemyName
          if (enemy === '*') {
            enemyName = '*'
          } else if (enemy === constants.GLOBAL_DROP) {
            enemyName = enemy
          } else if (enemy === 'Librarian') {
            enemyname = enemy
          } else {
            enemyName = enemy.name
            const enemiesDrops = enemies.enemiesDrops
            const amb = enemiesDrops.filter(function(enemy) {
              return enemy.name === enemyName
            })
            enemyName = enemyName.replace(/\s+/g, '')
            if (amb.length > 1 && enemy !== amb[0]) {
              enemyName += '-' + enemy.level
            }
          }
          drops.blocked[enemyName] =
            self.drops.blocked.get(enemy).slice().map(function(item) {
              return item ? item.name : undefined
            })
        })
      }
      Array.from(self.drops.keys()).forEach(function(enemy) {
        let enemyName
        if (enemy === '*') {
          enemyName = '*'
        } else if (enemy === constants.GLOBAL_DROP) {
          enemyName = enemy
        } else {
          enemyName = enemy.name
          const enemiesDrops = enemies.enemiesDrops
          const amb = enemiesDrops.filter(function(enemy) {
            return enemy.name === enemyName
          })
          enemyName = enemyName.replace(/\s+/g, '')
          if (amb.length > 1 && enemy !== amb[0]) {
            enemyName += '-' + enemy.level
          }
        }
        drops[enemyName] = self.drops.get(enemy).slice().map(function(item) {
          return item ? item.name : undefined
        })
      })
    }
    let equipment = self.equipment
    if (typeof(equipment) === 'object') {
      equipment = {}
      if (self.equipment.blocked) {
        equipment.blocked = {}
        Object.getOwnPropertyNames(self.equipment.blocked).forEach(
          function(slot) {
            equipment.blocked[slot] = self.equipment.blocked[slot].map(
              function(item) {
                return item.name
              }
            )
          }
        )
      }
      Object.getOwnPropertyNames(self.equipment).filter(function(slot) {
        return self.equipment[slot] && slot !== 'blocked'
      }).forEach(function(slot) {
        equipment[slot] = self.equipment[slot].map(function(item) {
          if (item) {
            return item.name
          }
        })
      })
    }
    let rewards = self.rewards
    if (typeof(rewards) === 'object') {
      rewards = {}
      if (self.rewards.blocked) {
        rewards.blocked = {}
        Object.getOwnPropertyNames(self.rewards.blocked).forEach(
          function(reward) {
            rewards.blocked[reward] = self.rewards.blocked[reward].map(
              function(item) {
                return item.name
              }
            )
          }
        )
      }
      Object.getOwnPropertyNames(self.rewards).filter(function(reward) {
        return reward !== 'blocked'
      }).forEach(function(reward) {
        rewards[reward] = self.rewards[reward].map(function(item) {
          if (item) {
            return item.name
          }
        })
      })
    }
    let items = self.items
    if (typeof(items) === 'object') {
      items = {}
      if (self.items.blocked) {
        items.blocked = {}
        Object.getOwnPropertyNames(self.items.blocked).forEach(function(zone) {
          items.blocked[zone] = {}
          Array.from(self.items.blocked[zone].keys()).forEach(function(item) {
            const indexes = self.items.blocked[zone].get(item)
            let itemName
            if (item === '*') {
              itemName = '*'
            } else {
              itemName = item.name
            }
            items.blocked[zone][itemName] = {}
            Object.getOwnPropertyNames(indexes).forEach(function(index) {
              const replace = self.items.blocked[zone].get(item)[index]
              items.blocked[zone][itemName][index] = replace.map(
                function(item) {
                  return item.name
                }
              )
            })
          })
        })
      }
      Object.getOwnPropertyNames(self.items).filter(function(zone) {
        return zone !== 'blocked'
      }).forEach(function(zone) {
        items[zone] = {}
        Array.from(self.items[zone].keys()).forEach(function(item) {
          const indexes = self.items[zone].get(item)
          let itemName
          if (item === '*') {
            itemName = '*'
          } else {
            itemName = item.name
          }
          items[zone][itemName] = {}
          Object.getOwnPropertyNames(indexes).forEach(function(index) {
            const replace = self.items[zone].get(item)[index]
            items[zone][itemName][index] = replace.map(function(item) {
              return item.name
            })
          })
        })
      })
    }
    let relicLocations = self.locations
    if (typeof(relics) === 'object') {
      relicLocations = {}
      relics.concat(extension).map(function(location) {
        if (typeof(location.ability) === 'string') {
          return location.ability
        }
        return location.name
      }).forEach(function(location) {
        if (self.locations[location]) {
          const locks = self.locations[location].map(function(lock) {
            return Array.from(lock).join('')
          })
          relicLocations[location] = relicLocations[location] || []
          Array.prototype.push.apply(relicLocations[location], locks)
        }
        if (self.escapes[location]) {
          const locks = self.escapes[location].map(function(lock) {
            return '+' + Array.from(lock).join('')
          })
          relicLocations[location] = relicLocations[location] || []
          Array.prototype.push.apply(relicLocations[location], locks)
        }
      })
      if (self.locations.placed) {
        relicLocations.placed = self.locations.placed
      }
      if (self.locations.replaced) {
        relicLocations.replaced = self.locations.replaced
      }
      if (self.locations.blocked) {
        relicLocations.blocked = self.locations.blocked
      }
      if (self.locations.goalItems) {
        relicLocations.goalItems = self.locations.goalItems
      }
      if (self.goal) {
        let target = self.target.min.toString()
        if ('max' in self.target) {
          target += '-' + self.target.max.toString()
        }
        relicLocations[target] = self.goal.map(function(lock) {
          return Array.from(lock).join('')
        })
      }
      if (self.extension) {
        relicLocations.extension = self.extension
      }
      if (!self.leakPrevention) {
        relicLocations.leakPrevention = false
      }
      if (self.thrustSword) {
        relicLocations.thrustSwordAbility = true
      }
    }
    const stats = self.stats
    const itemnamerando = self.itemnamerando
    const music = self.music
    const turkey = self.turkey
    const colorrando = self.colorrando
    const magicmax = self.magicmax
    const antifreeze = self.antifreeze
    const mypurse = self.mypurse
    const iws = self.iws
    const fastwarp = self.fastwarp
    const noprologue = self.noprologue
    const unlocked = self.unlocked
    const surprise = self.surprise
    const enemyStatRando = self.enemyStatRando
    const elemChaos = self.elemChaos
    const shopPriceRando = self.shopPriceRando
    const startRoomRando = self.startRoomRando
    const startRoomRando2nd = self.startRoomRando2nd
    const domino = self.domino
    const rlbc = self.rlbc
    const immunityPotion = self.immunityPotion
    const godspeed = self.godspeed
    const libShort = self.libShort
    const singleHitGear = self.singleHitGear
    const revCastleTeleport = self.revCastleTeleport
    const zeroDollarRelic = self.zeroDollarRelic
    const openClockStatue = self.openClockStatue
    const spikeRoom = self.spikeRoom
    const lycan = self.lycan
    const warlock = self.warlock
    const nimbleLite = self.nimbleLite
    const levelOne = self.levelOne
    const instantDeath = self.instantDeath
    const cornucopia = self.cornucopia
    const enhancedWeapons = self.enhancedWeapons
    const gravityBoost = self.gravityBoost
    const mapReveal = self.mapReveal
    const dashSoundRando = self.dashSoundRando
    const newGoals = self.newGoals
    const startStatRando = self.startStatRando
    const writes = self.writes
    return new Preset(
      self.metadata.id,
      self.metadata.name,
      self.metadata.description,
      self.metadata.author,
      self.metadata.knowledgeCheck,
      self.metadata.metaExtension,
      self.metadata.metaComplexity,
      self.metadata.itemStats,
      self.metadata.timeFrame,
      self.metadata.moddedLevel,
      self.metadata.castleType,
      self.metadata.transformEarly,
      self.metadata.transformFocus,
      self.metadata.winCondition,
      self.metadata.weight || 0,
      self.metadata.hidden,
      self.metadata.override,
      drops,
      equipment,
      items,
      rewards,
      relicLocations,
      stats,
      itemnamerando,
      music,
      turkey,
      colorrando,
      magicmax,
      antifreeze,
      mypurse,
      iws,
      fastwarp,
      noprologue,
      unlocked,
      surprise,
      enemyStatRando,
      elemChaos,
      shopPriceRando,
      startRoomRando,
      startRoomRando2nd,
      domino,
      rlbc,
      immunityPotion,
      godspeed,
      libShort,
      singleHitGear,
      revCastleTeleport,
      zeroDollarRelic,
      openClockStatue,
      spikeRoom,
      lycan,
      warlock,
      nimbleLite,
      levelOne,
      instantDeath,
      cornucopia,
      enhancedWeapons,
      gravityBoost,
      mapReveal,
      dashSoundRando,
      newGoals,
      startStatRando,
      writes,
    )
  }

  function addEventListener(event, listener) {
    if ('addEventListener' in this) {
      this.addEventListener(event, listener)
    } else {
      this.on(event, listener)
    }
  }

  function loadWorker(worker, url) {
    if(self){
      selectedPreset = self.sotnRando.selectedPreset
    }else{
      selectedPreset = null
    }
    worker.postMessage({
      url: url,
      selectedPreset: selectedPreset
    })
  }
  
  // =========================================================================
  //  #region Start Options Functions
  // =========================== Sorted 2026.02.15 ===========================
  // ============================= Main Program ==============================

  function applyTrackingByte() {
    const data = new checked()
    data.writeChar(0x37134C4,numToHex(trackByteM))	// RAM Address 0x 09A0AC
    return data
  }

  // A master function and table series to handle randomizer options
  // that require additional code
  function randoFuncMaster(optWrite) {
    // randomizer options that require additional code.
    // 0x3711a68 is loaded from CD by separate code
    const data = new checked()
    let offset
	
    // console.log('optwrite: ' + optWrite)

    offset = 0xf96d8
    // call the sector load
    offset = data.writeWord(offset, 0x0c038ba6)
    data.writeWord(offset, 0x00000000)

    // Sector Load Function
    offset = 0xf87b0
    offset = data.writeWord(offset, 0x3c01800a)
    offset = data.writeWord(offset, 0xac208850)
    offset = data.writeWord(offset, 0x27bdffe0)
    offset = data.writeWord(offset, 0x3c020026)
    offset = data.writeWord(offset, 0x34422905)
    offset = data.writeWord(offset, 0x34040002)
    offset = data.writeWord(offset, 0x27a50010)
    offset = data.writeWord(offset, 0x34060000)
    offset = data.writeWord(offset, 0xafbf0018)
    offset = data.writeWord(offset, 0x0c006578)
    offset = data.writeWord(offset, 0xafa20010)
    offset = data.writeWord(offset, 0x3404000e)
    offset = data.writeWord(offset, 0x3c058009)
    offset = data.writeWord(offset, 0x34a588b0)
    offset = data.writeWord(offset, 0x0c007020)
    offset = data.writeWord(offset, 0x34060080)
    offset = data.writeWord(offset, 0x34040000)
    offset = data.writeWord(offset, 0x0c007062)
    offset = data.writeWord(offset, 0x34050000)
    offset = data.writeWord(offset, 0x34020000)
    offset = data.writeWord(offset, 0x8fbf0018)
    offset = data.writeWord(offset, 0x27bd0020)
    offset = data.writeWord(offset, 0x03e00008)
    offset = data.writeWord(offset, 0x00000000)

	// Note: in master source the first two word writes with values 0x69696969 and 0xFEFEFEFE
	// are the place holders for optWrite and the MapCell values. Don't include them in the big block of writes
	// as that would offset everything. The optWrite an MapCell writes are handled below.
    // Start the master function with jump tables
    offset = 0x3711a68

    // optionWrite is a bit indicator of all options
    // marked for reading later by ASM or tracker
    offset = data.writeWord(offset,optWrite)
    // Skip 1 word for the MapCellAddress and Mask, so we jump over offset = 0x3711a6c to 0x3711a70
    offset = 0x3711a70

    offset = data.writeWord(offset,0x0802623c)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0802627a)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0802636d)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0802637c)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x080263b7)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x080263f2)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x27bdffe0)
    offset = data.writeWord(offset,0xafbf0010)
    offset = data.writeWord(offset,0x0c03c182)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34040300)
    offset = data.writeWord(offset,0x8c850000)
    offset = data.writeWord(offset,0x3c06b000)
    offset = data.writeWord(offset,0x34c60000)
    offset = data.writeWord(offset,0x0a62824)
    offset = data.writeWord(offset,0x14a60004)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c058009)
    offset = data.writeWord(offset,0x34a58ff8)
    offset = data.writeWord(offset,0xac850000)
    offset = data.writeWord(offset,0x3c048009)
    offset = data.writeWord(offset,0x348488b4)
    offset = data.writeWord(offset,0x3c058006)
    offset = data.writeWord(offset,0x94860000)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x10c00006)
    offset = data.writeWord(offset,0x0a62821)
    offset = data.writeWord(offset,0x90a60000)
    offset = data.writeWord(offset,0x90870002)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0c73025)
    offset = data.writeWord(offset,0xa0a60000)
    offset = data.writeWord(offset,0x3c048009)
    offset = data.writeWord(offset,0x348488b0)
    offset = data.writeWord(offset,0x8c860000)
    offset = data.writeWord(offset,0x3c058000)
    offset = data.writeWord(offset,0x34a50000)
    offset = data.writeWord(offset,0x0c53024)
    offset = data.writeWord(offset,0x10c00003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0c026299)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c048009)
    offset = data.writeWord(offset,0x348488b0)
    offset = data.writeWord(offset,0x8c860000)
    offset = data.writeWord(offset,0x3c050100)
    offset = data.writeWord(offset,0x34a50000)
    offset = data.writeWord(offset,0x0c53024)
    offset = data.writeWord(offset,0x10c00003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0c02630c)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c048009)
    offset = data.writeWord(offset,0x348488b0)
    offset = data.writeWord(offset,0x8c850030)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34a60000)
    offset = data.writeWord(offset,0x3c078000)
    offset = data.writeWord(offset,0x34e70000)
    offset = data.writeWord(offset,0x0c73024)
    offset = data.writeWord(offset,0x10c00003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0a0f809)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x8fbf0010)
    offset = data.writeWord(offset,0x27bd0020)
    offset = data.writeWord(offset,0x03e00008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c028004)
    offset = data.writeWord(offset,0x9045925d)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x38a500ff)
    offset = data.writeWord(offset,0x30a50040)
    offset = data.writeWord(offset,0x10a00008)
    offset = data.writeWord(offset,0x3c028007)
    offset = data.writeWord(offset,0x9042bbfb)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x10400004)
    offset = data.writeWord(offset,0x34180022)
    offset = data.writeWord(offset,0x341988be)
    offset = data.writeWord(offset,0x18000003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34180002)
    offset = data.writeWord(offset,0x34197c0e)
    offset = data.writeWord(offset,0x3c02800f)
    offset = data.writeWord(offset,0xa0581724)
    offset = data.writeWord(offset,0x3b180020)
    offset = data.writeWord(offset,0xa05832a4)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c02800a)
    offset = data.writeWord(offset,0xa4593c98)
    offset = data.writeWord(offset,0x34040000)
    offset = data.writeWord(offset,0x0804390b)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x27bdffe0)
    offset = data.writeWord(offset,0xafbf0004)
    offset = data.writeWord(offset,0x3c068009)
    offset = data.writeWord(offset,0x34c68a50)
    offset = data.writeWord(offset,0x3c078009)
    offset = data.writeWord(offset,0x8cc40000)
    offset = data.writeWord(offset,0x34e77490)
    offset = data.writeWord(offset,0x94e50000)
    offset = data.writeWord(offset,0x10800007)
    offset = data.writeWord(offset,0x30a5a000)
    offset = data.writeWord(offset,0x14a00039)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0c0262e2)
    offset = data.writeWord(offset,0x34040000)
    offset = data.writeWord(offset,0x080262dd)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x94e40004)
    offset = data.writeWord(offset,0x94e20004)
    offset = data.writeWord(offset,0x3c068009)
    offset = data.writeWord(offset,0x34c68a54)
    offset = data.writeWord(offset,0x30848000)
    offset = data.writeWord(offset,0x10800005)
    offset = data.writeWord(offset,0x8cc50000)
    offset = data.writeWord(offset,0x34040010)
    offset = data.writeWord(offset,0x24a50001)
    offset = data.writeWord(offset,0xacc50000)
    offset = data.writeWord(offset,0xacc40004)
    offset = data.writeWord(offset,0x30422000)
    offset = data.writeWord(offset,0x10400006)
    offset = data.writeWord(offset,0x8cc50008)
    offset = data.writeWord(offset,0x34040010)
    offset = data.writeWord(offset,0x24a50001)
    offset = data.writeWord(offset,0xacc50008)
    offset = data.writeWord(offset,0x34050010)
    offset = data.writeWord(offset,0xacc4000c)
    offset = data.writeWord(offset,0x8cc50004)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x10a00005)
    offset = data.writeWord(offset,0x24a5ffff)
    offset = data.writeWord(offset,0xacc50004)
    offset = data.writeWord(offset,0x14a00002)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0xacc00000)
    offset = data.writeWord(offset,0x8cc5000c)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x10a00005)
    offset = data.writeWord(offset,0x24a5ffff)
    offset = data.writeWord(offset,0xacc5000c)
    offset = data.writeWord(offset,0x14a00002)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0xacc00008)
    offset = data.writeWord(offset,0x8cc50000)
    offset = data.writeWord(offset,0x8cc20008)
    offset = data.writeWord(offset,0x34070002)
    offset = data.writeWord(offset,0x10a70004)
    offset = data.writeWord(offset,0x10470003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x080262dd)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0xacc00000)
    offset = data.writeWord(offset,0xacc00004)
    offset = data.writeWord(offset,0xacc00008)
    offset = data.writeWord(offset,0xacc0000c)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0c0262e2)
    offset = data.writeWord(offset,0x34040001)
    offset = data.writeWord(offset,0x080262dd)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x8fbf0004)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x27bd0020)
    offset = data.writeWord(offset,0x03e00008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c068009)
    offset = data.writeWord(offset,0x34c68a50)
    offset = data.writeWord(offset,0xacc40000)
    offset = data.writeWord(offset,0x10800008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34050002)
    offset = data.writeWord(offset,0x34044000)
    offset = data.writeWord(offset,0x3408c000)
    offset = data.writeWord(offset,0x3407fffd)
    offset = data.writeWord(offset,0x34020002)
    offset = data.writeWord(offset,0x080262f3)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34050001)
    offset = data.writeWord(offset,0x34048000)
    offset = data.writeWord(offset,0x34084000)
    offset = data.writeWord(offset,0x3407fffe)
    offset = data.writeWord(offset,0x34020003)
    offset = data.writeWord(offset,0x3c068011)
    offset = data.writeWord(offset,0xa4c52b7c)
    offset = data.writeWord(offset,0xa4c42b84)
    offset = data.writeWord(offset,0xa4c52d8c)
    offset = data.writeWord(offset,0xa4c42d94)
    offset = data.writeWord(offset,0xa4c52cdc)
    offset = data.writeWord(offset,0xa4c42ce4)
    offset = data.writeWord(offset,0xa4c52f84)
    offset = data.writeWord(offset,0xa4c42f88)
    offset = data.writeWord(offset,0xa4c82f68)
    offset = data.writeWord(offset,0xa4c72f64)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c06800a)
    offset = data.writeWord(offset,0x34c6e000)
    offset = data.writeWord(offset,0xa4c20488)
    offset = data.writeWord(offset,0xa4c20490)
    offset = data.writeWord(offset,0xa4c20498)
    offset = data.writeWord(offset,0xa4c204a0)
    offset = data.writeWord(offset,0xa4c204a8)
    offset = data.writeWord(offset,0xa4c204b0)
    offset = data.writeWord(offset,0xa4c204b8)
    offset = data.writeWord(offset,0xa4c204c0)
    offset = data.writeWord(offset,0x03e00008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x27bdffe0)
    offset = data.writeWord(offset,0xafbf0010)
    offset = data.writeWord(offset,0x3c058009)
    offset = data.writeWord(offset,0x34a57c10)
    offset = data.writeWord(offset,0x8ca20000)
    offset = data.writeWord(offset,0x34040033)
    offset = data.writeWord(offset,0x0441023)
    offset = data.writeWord(offset,0x14400055)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c158009)
    offset = data.writeWord(offset,0x36b58d24)
    offset = data.writeWord(offset,0x96a40000)
    offset = data.writeWord(offset,0x34060001)
    offset = data.writeWord(offset,0x0862021)
    offset = data.writeWord(offset,0x34870000)
    offset = data.writeWord(offset,0x3405003c)
    offset = data.writeWord(offset,0x0852023)
    offset = data.writeWord(offset,0x14800049)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34870000)
    offset = data.writeWord(offset,0x3c108009)
    offset = data.writeWord(offset,0x36108d28)
    offset = data.writeWord(offset,0x3c118009)
    offset = data.writeWord(offset,0x36318d2c)
    offset = data.writeWord(offset,0x3c128006)
    offset = data.writeWord(offset,0x3652ebd8)
    offset = data.writeWord(offset,0x8e080000)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x35090000)
    offset = data.writeWord(offset,0x0948c0)
    offset = data.writeWord(offset,0x36330000)
    offset = data.writeWord(offset,0x02699821)
    offset = data.writeWord(offset,0x96640000)
    offset = data.writeWord(offset,0x96450000)
    offset = data.writeWord(offset,0x34090002)
    offset = data.writeWord(offset,0x14850008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3409000d)
    offset = data.writeWord(offset,0x01064021)
    offset = data.writeWord(offset,0x15090002)
    offset = data.writeWord(offset,0x34170000)
    offset = data.writeWord(offset,0x01094023)
    offset = data.writeWord(offset,0x08026328)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c14800a)
    offset = data.writeWord(offset,0x3694381c)
    offset = data.writeWord(offset,0x0c03a9c8)
    offset = data.writeWord(offset,0x34090002)
    offset = data.writeWord(offset,0xa6420000)
    offset = data.writeWord(offset,0xa6820000)
    offset = data.writeWord(offset,0x26f70001)
    offset = data.writeWord(offset,0x0289a021)
    offset = data.writeWord(offset,0x02699821)
    offset = data.writeWord(offset,0x02499021)
    offset = data.writeWord(offset,0x96640000)
    offset = data.writeWord(offset,0x96450000)
    offset = data.writeWord(offset,0x340a0004)
    offset = data.writeWord(offset,0x1557fff4)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x08026366)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0xb1e7c287)
    offset = data.writeWord(offset,0x94749499)
    offset = data.writeWord(offset,0xa9e8ae88)
    offset = data.writeWord(offset,0x942c9c14)
    offset = data.writeWord(offset,0x9daaa64c)
    offset = data.writeWord(offset,0x9c68a46b)
    offset = data.writeWord(offset,0x956ca60f)
    offset = data.writeWord(offset,0xaca5c0e7)
    offset = data.writeWord(offset,0xa98ab5ed)
    offset = data.writeWord(offset,0xb922d183)
    offset = data.writeWord(offset,0xaceab92e)
    offset = data.writeWord(offset,0xc5a3da64)
    offset = data.writeWord(offset,0x9caca910)
    offset = data.writeWord(offset,0xc628d2ab)
    offset = data.writeWord(offset,0x94a894cb)
    offset = data.writeWord(offset,0xba69cb0e)
    offset = data.writeWord(offset,0x8c649487)
    offset = data.writeWord(offset,0xb24fc6f3)
    offset = data.writeWord(offset,0x9ca2acc3)
    offset = data.writeWord(offset,0xaa13b697)
    offset = data.writeWord(offset,0xb104b945)
    offset = data.writeWord(offset,0x9db5a21b)
    offset = data.writeWord(offset,0xb986d1e8)
    offset = data.writeWord(offset,0x9517915b)
    offset = data.writeWord(offset,0xb1e7c287)
    offset = data.writeWord(offset,0x94749499)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0xae080000)
    offset = data.writeWord(offset,0xaea70000)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x8fbf0010)
    offset = data.writeWord(offset,0x27bd0020)
    offset = data.writeWord(offset,0x03e00008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c028007)
    offset = data.writeWord(offset,0x8c422eec)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34430000)
    offset = data.writeWord(offset,0x30630001)
    offset = data.writeWord(offset,0x10600007)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0c03f8ea)
    offset = data.writeWord(offset,0x3404000c)
    offset = data.writeWord(offset,0x10400003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x08044185)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0804414a)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c028009)
    offset = data.writeWord(offset,0x94437494)
    offset = data.writeWord(offset,0x94427490)
    offset = data.writeWord(offset,0x34050002)
    offset = data.writeWord(offset,0x10850013)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34050003)
    offset = data.writeWord(offset,0x10850021)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x30420400)
    offset = data.writeWord(offset,0x10400008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34041000)
    offset = data.writeWord(offset,0x14640005)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x27bdffe8)
    offset = data.writeWord(offset,0xafbf0010)
    offset = data.writeWord(offset,0x08044527)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c028007)
    offset = data.writeWord(offset,0x8c422ee8)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x080444ad)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x30420400)
    offset = data.writeWord(offset,0x1040000a)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34044000)
    offset = data.writeWord(offset,0x14640007)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34050002)
    offset = data.writeWord(offset,0xac453404)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0xafbf0010)
    offset = data.writeWord(offset,0x0804448e)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c028007)
    offset = data.writeWord(offset,0x8c422ee8)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x08044409)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x30420400)
    offset = data.writeWord(offset,0x10400008)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3063a000)
    offset = data.writeWord(offset,0x10600005)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x27bdffe0)
    offset = data.writeWord(offset,0xafbf0018)
    offset = data.writeWord(offset,0x080443e0)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c028007)
    offset = data.writeWord(offset,0x8c422ee8)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x08044381)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x06030100)
    offset = data.writeWord(offset,0x2017100a)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x16220003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x0803d3b3)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x27bdffe0)
    offset = data.writeWord(offset,0xafbf0004)
    offset = data.writeWord(offset,0xafb60008)
    offset = data.writeWord(offset,0xafaf000c)
    offset = data.writeWord(offset,0x3402006d)
    offset = data.writeWord(offset,0x1622002a)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c028009)
    offset = data.writeWord(offset,0x34427c14)
    offset = data.writeWord(offset,0x8c420000)
    offset = data.writeWord(offset,0x340f0045)
    offset = data.writeWord(offset,0x01e27823)
    offset = data.writeWord(offset,0x34560000)
    offset = data.writeWord(offset,0x05e00022)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x340f003f)
    offset = data.writeWord(offset,0x02cfb023)
    offset = data.writeWord(offset,0x06c0001e)
    offset = data.writeWord(offset,0x26cf0001)
    offset = data.writeWord(offset,0x3c168009)
    offset = data.writeWord(offset,0x36d68ed0)
    offset = data.writeWord(offset,0x02cfb021)
    offset = data.writeWord(offset,0x92c20000)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x02028021)
    offset = data.writeWord(offset,0x3c028009)
    offset = data.writeWord(offset,0x34427c18)
    offset = data.writeWord(offset,0x8c420000)
    offset = data.writeWord(offset,0x340f0045)
    offset = data.writeWord(offset,0x01e27823)
    offset = data.writeWord(offset,0x34560000)
    offset = data.writeWord(offset,0x05e00010)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x340f003f)
    offset = data.writeWord(offset,0x02cfb023)
    offset = data.writeWord(offset,0x06c0000c)
    offset = data.writeWord(offset,0x26cf0001)
    offset = data.writeWord(offset,0x3c168009)
    offset = data.writeWord(offset,0x36d68ed0)
    offset = data.writeWord(offset,0x02cfb021)
    offset = data.writeWord(offset,0x92c20000)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x02028021)
    offset = data.writeWord(offset,0x34160000)
    offset = data.writeWord(offset,0x3c028009)
    offset = data.writeWord(offset,0x34427c00)
    offset = data.writeWord(offset,0x14530001)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x8faf000c)
    offset = data.writeWord(offset,0x8fb60008)
    offset = data.writeWord(offset,0x8fbf0004)
    offset = data.writeWord(offset,0x27bd0020)
    offset = data.writeWord(offset,0x3402007e)
    offset = data.writeWord(offset,0x0803d3b9)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x84422f6a)
    offset = data.writeWord(offset,0x3c048009)
    offset = data.writeWord(offset,0x8c847490)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x30840040)
    offset = data.writeWord(offset,0x2484ffc0)
    offset = data.writeWord(offset,0x10800003)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x08044ef3)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x08044f4a)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x3c048013)
    offset = data.writeWord(offset,0x0c004b24)
    offset = data.writeWord(offset,0x8c8462cc)
    offset = data.writeWord(offset,0x3c048002)
    offset = data.writeWord(offset,0x3484b788)
    offset = data.writeWord(offset,0xa4800000)
    offset = data.writeWord(offset,0x34030003)
    offset = data.writeWord(offset,0xa083ffdb)
    offset = data.writeWord(offset,0x34030060)
    offset = data.writeWord(offset,0xa083ffdf)
    offset = data.writeWord(offset,0x34050040)
    offset = data.writeWord(offset,0xa485ffe0)
    offset = data.writeWord(offset,0xa485ffe2)
    offset = data.writeWord(offset,0x34050080)
    offset = data.writeWord(offset,0xa485ffe4)
    offset = data.writeWord(offset,0x34050020)
    offset = data.writeWord(offset,0xa485ffe6)
    offset = data.writeWord(offset,0x3c048009)
    offset = data.writeWord(offset,0x34849098)
    offset = data.writeWord(offset,0x40057000)
    offset = data.writeWord(offset,0x0c004657)
    offset = data.writeWord(offset,0x40066800)
    offset = data.writeWord(offset,0x0c0045bf)
    offset = data.writeWord(offset,0x2404ffff)
    offset = data.writeWord(offset,0x3c048013)
    offset = data.writeWord(offset,0x0c004b87)
    offset = data.writeWord(offset,0x8c8462cc)
    offset = data.writeWord(offset,0x3c048006)
    offset = data.writeWord(offset,0x3484c37e)
    offset = data.writeWord(offset,0x90840000)
    offset = data.writeWord(offset,0x3c011f80)
    offset = data.writeWord(offset,0x34211814)
    offset = data.writeWord(offset,0x38840004)
    offset = data.writeWord(offset,0x30840004)
    offset = data.writeWord(offset,0x042180)
    offset = data.writeWord(offset,0x3c020500)
    offset = data.writeWord(offset,0x0441025)
    offset = data.writeWord(offset,0xac220000)
    offset = data.writeWord(offset,0x08026424)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x73617243)
    offset = data.writeWord(offset,0x450a2168)
    offset = data.writeWord(offset,0x253a4350)
    offset = data.writeWord(offset,0x41430a58)
    offset = data.writeWord(offset,0x3a455355)
    offset = data.writeWord(offset,0x05825)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0xffffffff)

    // Hook Master function into gameplay loop.
    data.writeWord(0xfaa38, 0x0c02622e)

    return data
  }

  // =========================================================================
  //  #region Randomizer Enhancements
  // =========================================================================
  
  // Space saved for Maria Saturn implementation - eldri7ch

  // =========================================================================
  // region# Preset: Boolean 
  // =========================================================================

  function applyTournamentModePatches() {
    const data = new checked()
    // Patch No Clip Mode Out.
    data.writeChar(0x0012655e, 0x00)

    return data
  }

  // Adds MP Vessel to replace Heart Vessel
  function applyMagicMaxPatches() {
    const data = new checked()
    // Set Starting Offset
    let offset = 0x00117b50
    // Patch MP Vessels function Heart Vessels
    // - code by MottZilla & graphics drawn by eldri7ch
    offset = data.writeWord(offset, 0x3c028004)
    offset = data.writeWord(offset, 0x8c42c9a0)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x10400003)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x0803f8e7)
    offset = data.writeWord(offset, 0x34020001)
    offset = data.writeWord(offset, 0x3c058009)
    offset = data.writeWord(offset, 0x8ca47bac)
    offset = data.writeWord(offset, 0x8ca67ba8)
    offset = data.writeWord(offset, 0x24840005)
    offset = data.writeWord(offset, 0xaca47bac)
    offset = data.writeWord(offset, 0x24c60005)
    offset = data.writeWord(offset, 0xaca67ba8)
    offset = data.writeWord(offset, 0x8ca47bb4)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x24840003)
    offset = data.writeWord(offset, 0xaca47bb0)
    offset = data.writeWord(offset, 0xaca47bb4)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c058013)
    offset = data.writeWord(offset, 0x34a57964)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x8ca40000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x24840001)
    offset = data.writeWord(offset, 0xaca40000)
    offset = data.writeWord(offset, 0x0803f8e7)
    offset = data.writeWord(offset, 0x34020000)
    // Patch GFX - MottZilla
    offset = 0x3868268
    offset = data.writeWord(offset, 0x40000000)
    offset = data.writeWord(offset, 0x3)
    offset = data.writeWord(offset, 0x40000000)
    offset = data.writeWord(offset, 0x3)
    offset = data.writeWord(offset, 0x40000000)
    offset = data.writeWord(offset, 0x3)
    offset = data.writeWord(offset, 0x40000000)
    offset = data.writeWord(offset, 0x3)
    offset += 0x20
    offset = data.writeWord(offset, 0xf7200000)
    offset = data.writeWord(offset, 0x277)
    offset = data.writeWord(offset, 0xf7200000)
    offset = data.writeWord(offset, 0x277)
    offset = data.writeWord(offset, 0xf7200000)
    offset = data.writeWord(offset, 0x277)
    offset = data.writeWord(offset, 0xf7200000)
    offset = data.writeWord(offset, 0x277)
    offset += 0x20
    offset = data.writeWord(offset, 0x97122000)
    offset = data.writeWord(offset, 0x22169)
    offset = data.writeWord(offset, 0x97122000)
    offset = data.writeWord(offset, 0x22169)
    offset = data.writeWord(offset, 0x97122000)
    offset = data.writeWord(offset, 0x22169)
    offset = data.writeWord(offset, 0x97122000)
    offset = data.writeWord(offset, 0x22169)
    offset += 0x20
    offset = data.writeWord(offset, 0x1f944300)
    offset = data.writeWord(offset, 0x344971)
    offset = data.writeWord(offset, 0x1f944300)
    offset = data.writeWord(offset, 0x344971)
    offset = data.writeWord(offset, 0x1f944300)
    offset = data.writeWord(offset, 0x344971)
    offset = data.writeWord(offset, 0x1f944300)
    offset = data.writeWord(offset, 0x344971)
    offset += 0x20
    offset = data.writeWord(offset, 0xa9432130)
    offset = data.writeWord(offset, 0x321449a)
    offset = data.writeWord(offset, 0xa9432130)
    offset = data.writeWord(offset, 0x321449a)
    offset = data.writeWord(offset, 0xa9432130)
    offset = data.writeWord(offset, 0x321449a)
    offset = data.writeWord(offset, 0xa9432130)
    offset = data.writeWord(offset, 0x321449a)
    offset += 0x20
    offset = data.writeWord(offset, 0x93319920)
    offset = data.writeWord(offset, 0x2992349)
    offset = data.writeWord(offset, 0x93319920)
    offset = data.writeWord(offset, 0x2992349)
    offset = data.writeWord(offset, 0x93319920)
    offset = data.writeWord(offset, 0x2992349)
    offset = data.writeWord(offset, 0x93319920)
    offset = data.writeWord(offset, 0x2992349)
    offset += 0x20
    offset = data.writeWord(offset, 0x3f2c7690)
    offset = data.writeWord(offset, 0x9679233)
    offset = data.writeWord(offset, 0x3f2c7690)
    offset = data.writeWord(offset, 0x9679233)
    offset = data.writeWord(offset, 0x3f2c7690)
    offset = data.writeWord(offset, 0x9679233)
    offset = data.writeWord(offset, 0x3f2c7690)
    offset = data.writeWord(offset, 0x9679233)
    offset += 0x20
    offset = data.writeWord(offset, 0xf29ccf60)
    offset = data.writeWord(offset, 0x6fab913)
    offset = data.writeWord(offset, 0xf29ccf60)
    offset = data.writeWord(offset, 0x6fab913)
    offset = data.writeWord(offset, 0xf293cf60)
    offset = data.writeWord(offset, 0x6fab913)
    offset = data.writeWord(offset, 0xf23c3f60)
    offset = data.writeWord(offset, 0x6fab913)
    offset += 0x20
    offset = data.writeWord(offset, 0x19accbf0)
    offset = data.writeWord(offset, 0xf9aaa91)
    offset = data.writeWord(offset, 0x19cfcbf0)
    offset = data.writeWord(offset, 0xf9aaa91)
    offset = data.writeWord(offset, 0x193f3bf0)
    offset = data.writeWord(offset, 0xf9aaa91)
    offset = data.writeWord(offset, 0x19cfcbf0)
    offset = data.writeWord(offset, 0xf9aaa91)
    offset += 0x20
    offset = data.writeWord(offset, 0x9accba70)
    offset = data.writeWord(offset, 0x79baaa9)
    offset = data.writeWord(offset, 0x9accba70)
    offset = data.writeWord(offset, 0x79baaa9)
    offset = data.writeWord(offset, 0x9ac3ba70)
    offset = data.writeWord(offset, 0x79baaa9)
    offset = data.writeWord(offset, 0x9a3c3a70)
    offset = data.writeWord(offset, 0x79baaa9)
    offset += 0x20
    offset = data.writeWord(offset, 0xabccaf00)
    offset = data.writeWord(offset, 0x79baaa)
    offset = data.writeWord(offset, 0xabccaf00)
    offset = data.writeWord(offset, 0x79baaa)
    offset = data.writeWord(offset, 0xabccaf00)
    offset = data.writeWord(offset, 0x79baaa)
    offset = data.writeWord(offset, 0xabccaf00)
    offset = data.writeWord(offset, 0x79baaa)
    offset += 0x20
    offset = data.writeWord(offset, 0xbbbaf000)
    offset = data.writeWord(offset, 0x79bab)
    offset = data.writeWord(offset, 0xbbbaf000)
    offset = data.writeWord(offset, 0x79bab)
    offset = data.writeWord(offset, 0xbbbaf000)
    offset = data.writeWord(offset, 0x79bab)
    offset = data.writeWord(offset, 0xbbbaf000)
    offset = data.writeWord(offset, 0x79bab)
    offset += 0x20
    offset = data.writeWord(offset, 0xaaa70000)
    offset = data.writeWord(offset, 0x79aa)
    offset = data.writeWord(offset, 0xaaa70000)
    offset = data.writeWord(offset, 0x79aa)
    offset = data.writeWord(offset, 0xaaa70000)
    offset = data.writeWord(offset, 0x79aa)
    offset = data.writeWord(offset, 0xaaa70000)
    offset = data.writeWord(offset, 0x79aa)
    offset += 0x20
    offset = data.writeWord(offset, 0xf7600000)
    offset = data.writeWord(offset, 0x67f)
    offset = data.writeWord(offset, 0xf7600000)
    offset = data.writeWord(offset, 0x67f)
    offset = data.writeWord(offset, 0xf7600000)
    offset = data.writeWord(offset, 0x67f)
    offset = data.writeWord(offset, 0xf7600000)
    offset = data.writeWord(offset, 0x67f)
    return data
  }

  function applyAntiFreezePatches() {
    const data = new checked()
    // Patch screen freeze value
    // Patch from Boss-Rush / MottZilla
    data.writeChar(0x00140a2c, 0x00)
    return data
  }

  function applyMyPursePatches() {
    const data = new checked()
    // Patch Death goes home
    // Patch from Boss-Rush / MottZilla
    data.writeWord(0x04baea08, 0x18000006)
    return data
  }

  function applyiwsPatches() {
    const data = new checked()
    // Patch wing smash duration
    // Patch from Bat-Master / MottZilla
    data.writeChar(0x00134074, 0x00)
    return data
  }

  function applyfastwarpPatches() {
    const data = new checked()
    // Patch warp animation speed
    // Patch from Aperture / MottZilla
    data.writeChar(0x0588be90, 0x02)
    data.writeChar(0x05a78fe4, 0x02)
    return data
  }

  function applynoprologuePatches() {
    const data = new checked()
    // Patch prologue removal; specifically setting the first room
    // to enter as NO3 instead of ST0
    let offset

    // Patch from Chaos-Lite / MottZilla
    data.writeChar(0x04392b1c, 0x41)

    // hook address to reset time attack
    offset = 0x00119b98
    // place hook in relic reset
    offset = data.writeWord(offset, 0x0803fef0)
    offset = data.writeWord(offset, 0x00000000)

    // start code in richter (no use in no-prologue) 
    offset = 0x001199b8
    // reset the time attack to allow bosses to spawn
    offset = data.writeWord(offset, 0xa0600000)
    offset = data.writeWord(offset, 0x2610ffff)
    offset = data.writeWord(offset, 0x0601fffd)
    offset = data.writeWord(offset, 0x2463ffff)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c038003)
    offset = data.writeWord(offset, 0x3463ca28)
    offset = data.writeWord(offset, 0x3410001b)
    offset = data.writeWord(offset, 0xac600000)
    offset = data.writeWord(offset, 0x2610ffff)
    offset = data.writeWord(offset, 0x0601fffd)
    offset = data.writeWord(offset, 0x24630004)
    offset = data.writeWord(offset, 0x3c028009)
    offset = data.writeWord(offset, 0x34427c34)
    offset = data.writeWord(offset, 0xac400000)
    offset = data.writeWord(offset, 0xac400004)
    offset = data.writeWord(offset, 0xac400008)
    offset = data.writeWord(offset, 0x0803ff6c)
    offset = data.writeWord(offset, 0x00000000)

    data.writeChar(0xae663, 0x02)
    // Change Room
    data.writeChar(0xae664, 0x00)

    // Always get HR & NB Prologue Rewards
    offset = 0x119c98
    offset = data.writeWord(offset, 0x18000002)
    offset = data.writeWord(offset, 0x00000000)
    offset = 0x119cfc
    offset = data.writeWord(offset, 0x00000000)

    return data
  }

  function applyunlockedPatches() {
    const data = new checked()
    //set tile overwrites to remove them
    const tileRemove = 0x00000000
    //set register 2 to 01 instead of whatever RAM said
    const memorySkip = 0x34020001
    //nop instruction follow-up
    const nopValue = 0x00000000
    // Patch the reverse entrance shortcut
    // remove the blocking tiles
    let offset = 0x051caaee
    data.writeWord(offset,tileRemove)
    offset += 0x40
    data.writeWord(offset,tileRemove)
    offset += 0x40
    data.writeWord(offset,tileRemove)
    offset += 0x40
    data.writeWord(offset,tileRemove)
    offset += 0x40
    data.writeWord(offset,tileRemove)
    offset += 0x40
    data.writeWord(offset,tileRemove)
    offset += 0x40
    data.writeWord(offset,tileRemove)
    offset += 0x40
    data.writeWord(offset,tileRemove)
    // move the entity down
    data.writeShort(0x051b03c2, 0x030e)
    data.writeShort(0x051afb80, 0x030e)
    // Patch Underground Caverns - Entrance shortcut
    offset = 0x05430050
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x05430518
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04ba840c
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04ba88ac
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    // Patch Marble Gallery - Entrance shortcut
    offset = 0x04ba8bc4
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04ba8dd4
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04ba8e00
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04ba918c
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04ba91b4
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x05430844
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x05430a80
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x05430bd0
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x05430e3c
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x05430e64
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    // Patch Warp Room - Entrance shortcut
    offset = 0x04bab2d4
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04bab534
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04bab674
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x054325dc
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x0543283c
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x0543297c
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    // Patch Olrox's Quarters - Royal Chapel shortcut
    offset = 0x046c082c
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    // Patch Colosseum - Royal Chapel shortcut
    offset = 0x0440100c
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    offset = 0x04401100
    offset = data.writeWord(offset, memorySkip)
    offset = data.writeWord(offset, nopValue)
    return data
  }

  function applysurprisePatches() {
    const data = new checked()
    //set tile overwrites to remove them
    const spritePal = 0x01020111
    // Patch the sprites for each relic; code by MottZilla
    // start with Soul of Bat
    let offset = 0x000b5550
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x140
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    data.writeWord(offset, spritePal)
    offset += 0x10
    return data
  }

  // a function to return a new value for a stat based on the
  // stat's original value
  function enemyNumStatRand(randomFloat, statAmt) {
    // temp holding space for the number to be converted
    let tempAmt
    // this will ultimately be our output
    let newAmt
    // set the temp to the new value for the stat
    tempAmt = Math.round(randomFloat * statAmt)
    // convert the new stat amount to hex width 4 to avoid giving
    // large HP enemies 15k+ HP
    newAmt = numToHex(tempAmt, 4)
    // return the resulting hex for implementation
    return newAmt
  }

  // a function to return a new value for a stat based on the
  // stat's original value
  function itemPriceStatRand(rng, priceAmt) {
    // set aside for floating decimal
    let randomFloat
    // temp holding space for the number to be converted
    let tempAmt
    // this will ultimately be our output
    let newAmt
    // select a random % between 50% and 150%
    randomFloat = (Math.floor(rng() * 100) +50) / 100
    // set the temp to the new value for the price
    tempAmt = Math.round(randomFloat * priceAmt)
    // convert the new stat amount to hex width 8 to match the current format
    newAmt = numToHex(tempAmt, 8)
    // return the resulting hex for implementation
    return newAmt
  }

  function halfChanceElementRando(rng) {
    let newType
    // We want nothing 50% of the time, and a random type all other times
    if(rng() >= 0.5) {
      return 0x0000
    }
    
    let typeList = [
      0x0020, // hit
      0x0040, // cut
      0x0080, // poison
      0x8000, // Fire
      0x2000, // Ice
      0x1000, // Holy
      0x4000, // Lightning
      0x0100, // Curse
      0x0200, // Stone
      0x0800  // Dark
    ]
    newType = typeList[Math.floor(rng() * Math.floor(typeList.length - 1))]
    return newType
  }

  function thirdChanceElementRando(rng) {
    let newType
    // We want nothing 33% of the time, and a random type all other times
    if(rng() >= 0.33) {
      return 0x0000
    }
    
    let typeList = [
      0x0020, // hit
      0x0040, // cut
      0x0080, // poison
      0x8000, // Fire
      0x2000, // Ice
      0x1000, // Holy
      0x4000, // Lightning
      0x0100, // Curse
      0x0200, // Stone
      0x0800  // Dark
    ]
    newType = typeList[Math.floor(rng() * Math.floor(typeList.length - 1))]
    return newType
  }

  function quarterChanceElementRando(rng) {
    let newType
    // We want nothing 50% of the time, and a random type all other times
    if(rng() >= 0.25) {
      return 0x0000
    }
    
    let typeList = [
      0x0020, // hit
      0x0040, // cut
      0x0080, // poison
      0x8000, // Fire
      0x2000, // Ice
      0x1000, // Holy
      0x4000, // Lightning
      0x0100, // Curse
      0x0200, // Stone
      0x0800  // Dark
    ]
    newType = typeList[Math.floor(rng() * Math.floor(typeList.length - 1))]
    return newType
  }

  function weaponElemRando(rng) {
    let newType
    let typeList = [
      0x0020, // hit
      0x0040, // cut
      0x0080, // poison
      0x8000, // Fire
      0x2000, // Ice
      0x1000, // Holy
      0x4000, // Lightning
      0x0100, // Curse
      0x0200, // Stone
      0x0800  // Dark
    ]
    newType = typeList[Math.floor(rng() * Math.floor(typeList.length - 1))]
    return newType
  }

  function enemyWeakTypeStatRand(rng) {
    let newType
    let typeList = [
      0x0020, // hit
      0x0040, // cut
      0x0080, // poison
      0x8000, // Fire
      0x2000, // Ice
      0x1000, // Holy
      0x4000, // Lightning
      0x0100, // Curse
      0x0200, // Stone
      0x0800  // Dark
    ]
    newType = typeList[Math.floor(rng() * Math.floor(typeList.length - 1))]
    return newType
  }

  function enemyAtkTypeStatRand(rng) {
    let newType
    let typeList = [
      // 0x0000, // No hitbox - Do not combine
      // 0x1000, // Hit 1/6 - Do not combine within the 0xn000 tier.
      //         // These do not combine with each other.
      //         // Do not combine with the 0x0n00 tier.
      // 0x2000, // hit - Do not combine within the 0xn000 tier.
      //         // These do not combine with each other.
      // 0x4000, // cut - Do not combine within the 0xn000 tier.
      //         // These do not combine with each other.
      // 0x5000, // cut 1/6 - Do not combine within the 0xn000 tier.
      //         // These do not combine with each other.
      //         // Do not combine with the 0x0n00 tier.
      // 0x6000, // weak cut - Do not combine
      // 0x8000, // Poison - Do not combine within the 0xn000 tier.
      //         // These do not combine with each other.
      // 0x0001, // Curse
      // 0x0002, // Stone
      // 0x0004, // Water
      // 0x0008, // Dark
      // 0x0010, // Holy
      // 0x0020, // Ice
      // 0x0040, // Lightning
      // 0x0080, // Fire
      // 0x0200, // Weak Hit - do not combine within the 0x0n00 tier.
      //         // These do not combine with each other.
      // 0x0400, // Big Toss - do not combine within the 0x0n00 tier.
      //         // These do not combine with each other.
      // 0x0600, // guard - do not combine.
      // 0x0700, // Cat - do not combine within the 0x0n00 tier.
      //         // These do not combine with each other.
      0x0000, // No hitbox
      0x0000, // No hitbox
      0x0000, // No hitbox
      0x0006, // guard
      0x0006, // guard
      0x0006, // guard
      0x0021, // Normal Hit
      0x0021, // Normal Hit
      0x0021, // Normal Hit
      0x0121, // Hit Curse
      0x0221, // Hit Stone
      0x0321, // Hit Stone Curse
      0x0421, // Hit Water
      0x0421, // Hit Water
      0x0421, // Hit Water
      0x0521, // Hit Water Curse
      0x0621, // Hit Water Stone
      0x0821, // Hit Dark
      0x0821, // Hit Dark
      0x0821, // Hit Dark
      0x0921, // Hit Dark Curse
      0x0a21, // Hit Dark Stone
      0x0c21, // Hit Dark Water
      0x0c21, // Hit Dark Water
      0x0c21, // Hit Dark Water
      0x1021, // Hit Holy
      0x1021, // Hit Holy
      0x1021, // Hit Holy
      0x1021, // Hit Holy
      0x1021, // Hit Holy
      0x1121, // Hit Holy Curse
      0x1221, // Hit Holy Stone
      0x1421, // Hit Holy Water
      0x1421, // Hit Holy Water
      0x1421, // Hit Holy Water
      0x1821, // Hit Holy Dark
      0x1821, // Hit Holy Dark
      0x1821, // Hit Holy Dark
      0x2021, // Hit Ice
      0x2021, // Hit Ice
      0x2021, // Hit Ice
      0x2121, // Hit Ice Curse
      0x2221, // Hit Ice Stone
      0x2421, // Hit Ice Water
      0x2821, // Hit Ice Dark
      0x2821, // Hit Ice Dark
      0x2821, // Hit Ice Dark
      0x3021, // Hit Holy Ice
      0x3021, // Hit Holy Ice
      0x3021, // Hit Holy Ice
      0x4021, // Hit Lightning
      0x4021, // Hit Lightning
      0x4021, // Hit Lightning
      0x4121, // Hit Lightning Curse
      0x4221, // Hit Lightning Stone
      0x4421, // Hit Lightning Water
      0x4421, // Hit Lightning Water
      0x4421, // Hit Lightning Water
      0x4821, // Hit Lightning Dark
      0x4821, // Hit Lightning Dark
      0x4821, // Hit Lightning Dark
      0x5021, // Hit Holy Lightning
      0x5021, // Hit Holy Lightning
      0x5021, // Hit Holy Lightning
      0x6021, // Hit Ice Lightning
      0x6021, // Hit Ice Lightning
      0x6021, // Hit Ice Lightning
      0x8021, // Hit Fire
      0x8021, // Hit Fire
      0x8021, // Hit Fire
      0x8121, // Hit Fire Curse
      0x8221, // Hit Fire Stone
      0x8421, // Hit Fire Water
      0x8421, // Hit Fire Water
      0x8421, // Hit Fire Water
      0x8821, // Hit Fire Dark
      0x8821, // Hit Fire Dark
      0x8821, // Hit Fire Dark
      0x9021, // Hit Holy Fire
      0x9021, // Hit Holy Fire
      0x9021, // Hit Holy Fire
      0xa021, // Hit Ice Fire
      0xa021, // Hit Ice Fire
      0xa021, // Hit Ice Fire
      0xc021, // Hit Lightning Fire
      0xc021, // Hit Lightning Fire
      0xc021, // Hit Lightning Fire
      0x0124, // Hit Curse
      0x0224, // Hit Stone
      0x0324, // Hit Stone Curse
      0x0424, // Hit Water
      0x0424, // Hit Water
      0x0424, // Hit Water
      0x0524, // Hit Water Curse
      0x0624, // Hit Water Stone
      0x0824, // Hit Dark
      0x0824, // Hit Dark
      0x0824, // Hit Dark
      0x0924, // Hit Dark Curse
      0x0a24, // Hit Dark Stone
      0x0c24, // Hit Dark Water
      0x0c24, // Hit Dark Water
      0x0c24, // Hit Dark Water
      0x1024, // Hit Holy
      0x1024, // Hit Holy
      0x1024, // Hit Holy
      0x1024, // Hit Holy
      0x1024, // Hit Holy
      0x1124, // Hit Holy Curse
      0x1224, // Hit Holy Stone
      0x1424, // Hit Holy Water
      0x1424, // Hit Holy Water
      0x1424, // Hit Holy Water
      0x1824, // Hit Holy Dark
      0x1824, // Hit Holy Dark
      0x1824, // Hit Holy Dark
      0x2024, // Hit Ice
      0x2024, // Hit Ice
      0x2024, // Hit Ice
      0x2124, // Hit Ice Curse
      0x2224, // Hit Ice Stone
      0x2424, // Hit Ice Water
      0x2824, // Hit Ice Dark
      0x2824, // Hit Ice Dark
      0x2824, // Hit Ice Dark
      0x3024, // Hit Holy Ice
      0x3024, // Hit Holy Ice
      0x3024, // Hit Holy Ice
      0x4024, // Hit Lightning
      0x4024, // Hit Lightning
      0x4024, // Hit Lightning
      0x4124, // Hit Lightning Curse
      0x4224, // Hit Lightning Stone
      0x4424, // Hit Lightning Water
      0x4424, // Hit Lightning Water
      0x4424, // Hit Lightning Water
      0x4824, // Hit Lightning Dark
      0x4824, // Hit Lightning Dark
      0x4824, // Hit Lightning Dark
      0x5024, // Hit Holy Lightning
      0x5024, // Hit Holy Lightning
      0x5024, // Hit Holy Lightning
      0x6024, // Hit Ice Lightning
      0x6024, // Hit Ice Lightning
      0x6024, // Hit Ice Lightning
      0x8024, // Hit Fire
      0x8024, // Hit Fire
      0x8024, // Hit Fire
      0x8124, // Hit Fire Curse
      0x8224, // Hit Fire Stone
      0x8424, // Hit Fire Water
      0x8424, // Hit Fire Water
      0x8424, // Hit Fire Water
      0x8824, // Hit Fire Dark
      0x8824, // Hit Fire Dark
      0x8824, // Hit Fire Dark
      0x9024, // Hit Holy Fire
      0x9024, // Hit Holy Fire
      0x9024, // Hit Holy Fire
      0xa024, // Hit Ice Fire
      0xa024, // Hit Ice Fire
      0xa024, // Hit Ice Fire
      0xc024, // Hit Lightning Fire
      0xc024, // Hit Lightning Fire
      0xc024, // Hit Lightning Fire
      0x0041, // Normal Cut
      0x0041, // Normal Cut
      0x0041, // Normal Cut
      0x0141, // Cut Curse
      0x0241, // Cut Stone
      0x0341, // Cut Stone Curse
      0x0441, // Cut Water
      0x0441, // Cut Water
      0x0441, // Cut Water
      0x0541, // Cut Water Curse
      0x0641, // Cut Water Stone
      0x0841, // Cut Dark
      0x0841, // Cut Dark
      0x0841, // Cut Dark
      0x0941, // Cut Dark Curse
      0x0a41, // Cut Dark Stone
      0x0c41, // Cut Dark Water
      0x0c41, // Cut Dark Water
      0x0c41, // Cut Dark Water
      0x1041, // Cut Holy
      0x1041, // Cut Holy
      0x1041, // Cut Holy
      0x1141, // Cut Holy Curse
      0x1241, // Cut Holy Stone
      0x1441, // Cut Holy Water
      0x1441, // Cut Holy Water
      0x1441, // Cut Holy Water
      0x1841, // Cut Holy Dark
      0x1841, // Cut Holy Dark
      0x1841, // Cut Holy Dark
      0x2041, // Cut Ice
      0x2041, // Cut Ice
      0x2041, // Cut Ice
      0x2141, // Cut Ice Curse
      0x2241, // Cut Ice Stone
      0x2441, // Cut Ice Water
      0x2441, // Cut Ice Water
      0x2441, // Cut Ice Water
      0x2841, // Cut Ice Dark
      0x2841, // Cut Ice Dark
      0x2841, // Cut Ice Dark
      0x3041, // Cut Holy Ice
      0x3041, // Cut Holy Ice
      0x3041, // Cut Holy Ice
      0x4041, // Cut Lightning
      0x4041, // Cut Lightning
      0x4041, // Cut Lightning
      0x4141, // Cut Lightning Curse
      0x4241, // Cut Lightning Stone
      0x4441, // Cut Lightning Water
      0x4441, // Cut Lightning Water
      0x4441, // Cut Lightning Water
      0x4841, // Cut Lightning Dark
      0x4841, // Cut Lightning Dark
      0x4841, // Cut Lightning Dark
      0x5041, // Cut Holy Lightning
      0x5041, // Cut Holy Lightning
      0x5041, // Cut Holy Lightning
      0x6041, // Cut Ice Lightning
      0x6041, // Cut Ice Lightning
      0x6041, // Cut Ice Lightning
      0x8041, // Cut Fire
      0x8041, // Cut Fire
      0x8041, // Cut Fire
      0x8141, // Cut Fire Curse
      0x8241, // Cut Fire Stone
      0x8441, // Cut Fire Water
      0x8441, // Cut Fire Water
      0x8441, // Cut Fire Water
      0x8841, // Cut Fire Dark
      0x8841, // Cut Fire Dark
      0x8841, // Cut Fire Dark
      0x9041, // Cut Holy Fire
      0x9041, // Cut Holy Fire
      0x9041, // Cut Holy Fire
      0xa041, // Cut Ice Fire
      0xa041, // Cut Ice Fire
      0xa041, // Cut Ice Fire
      0xc041, // Cut Lightning Fire
      0xc041, // Cut Lightning Fire
      0xc041, // Cut Lightning Fire
      0x0044, // Normal Cut
      0x0044, // Normal Cut
      0x0044, // Normal Cut
      0x0144, // Cut Curse
      0x0244, // Cut Stone
      0x0344, // Cut Stone Curse
      0x0444, // Cut Water
      0x0444, // Cut Water
      0x0444, // Cut Water
      0x0544, // Cut Water Curse
      0x0644, // Cut Water Stone
      0x0844, // Cut Dark
      0x0844, // Cut Dark
      0x0844, // Cut Dark
      0x0944, // Cut Dark Curse
      0x0a44, // Cut Dark Stone
      0x0c44, // Cut Dark Water
      0x0c44, // Cut Dark Water
      0x0c44, // Cut Dark Water
      0x1044, // Cut Holy
      0x1044, // Cut Holy
      0x1044, // Cut Holy
      0x1144, // Cut Holy Curse
      0x1244, // Cut Holy Stone
      0x1444, // Cut Holy Water
      0x1444, // Cut Holy Water
      0x1444, // Cut Holy Water
      0x1844, // Cut Holy Dark
      0x1844, // Cut Holy Dark
      0x1844, // Cut Holy Dark
      0x2044, // Cut Ice
      0x2044, // Cut Ice
      0x2044, // Cut Ice
      0x2144, // Cut Ice Curse
      0x2244, // Cut Ice Stone
      0x2444, // Cut Ice Water
      0x2444, // Cut Ice Water
      0x2444, // Cut Ice Water
      0x2844, // Cut Ice Dark
      0x2844, // Cut Ice Dark
      0x2844, // Cut Ice Dark
      0x3044, // Cut Holy Ice
      0x3044, // Cut Holy Ice
      0x3044, // Cut Holy Ice
      0x4044, // Cut Lightning
      0x4044, // Cut Lightning
      0x4044, // Cut Lightning
      0x4144, // Cut Lightning Curse
      0x4244, // Cut Lightning Stone
      0x4444, // Cut Lightning Water
      0x4444, // Cut Lightning Water
      0x4444, // Cut Lightning Water
      0x4844, // Cut Lightning Dark
      0x4844, // Cut Lightning Dark
      0x4844, // Cut Lightning Dark
      0x5044, // Cut Holy Lightning
      0x5044, // Cut Holy Lightning
      0x5044, // Cut Holy Lightning
      0x6044, // Cut Ice Lightning
      0x6044, // Cut Ice Lightning
      0x6044, // Cut Ice Lightning
      0x8044, // Cut Fire
      0x8044, // Cut Fire
      0x8044, // Cut Fire
      0x8144, // Cut Fire Curse
      0x8244, // Cut Fire Stone
      0x8444, // Cut Fire Water
      0x8444, // Cut Fire Water
      0x8444, // Cut Fire Water
      0x8844, // Cut Fire Dark
      0x8844, // Cut Fire Dark
      0x8844, // Cut Fire Dark
      0x9044, // Cut Holy Fire
      0x9044, // Cut Holy Fire
      0x9044, // Cut Holy Fire
      0xa044, // Cut Ice Fire
      0xa044, // Cut Ice Fire
      0xa044, // Cut Ice Fire
      0xc044, // Cut Lightning Fire
      0xc044, // Cut Lightning Fire
      0xc044, // Cut Lightning Fire
      0x0080, // Normal Poison
      0x0080, // Normal Poison
      0x0080, // Normal Poison
      0x0180, // Poison Curse
      0x0280, // Poison Stone
      0x0480, // Poison Water
      0x0480, // Poison Water
      0x0480, // Poison Water
      0x0880, // Poison Dark
      0x0880, // Poison Dark
      0x0880, // Poison Dark
      0x1080, // Poison Holy
      0x1080, // Poison Holy
      0x1080, // Poison Holy
      0x2080, // Poison Ice
      0x2080, // Poison Ice
      0x2080, // Poison Ice
      0x4080, // Poison Lightning
      0x4080, // Poison Lightning
      0x4080, // Poison Lightning
      0x8080, // Poison Fire
      0x8080, // Poison Fire
      0x8080, // Poison Fire
      0x0084, // Poison Big Toss
      0x0084, // Poison Big Toss
      0x0084, // Poison Big Toss
      0x0184, // Poison Big Toss Curse
      0x0284, // Poison Big Toss Stone
      0x0484, // Poison Big Toss Water
      0x0484, // Poison Big Toss Water
      0x0484, // Poison Big Toss Water
      0x0884, // Poison Big Toss Dark
      0x0884, // Poison Big Toss Dark
      0x0884, // Poison Big Toss Dark
      0x1084, // Poison Big Toss Holy
      0x1084, // Poison Big Toss Holy
      0x1084, // Poison Big Toss Holy
      0x2084, // Poison Big Toss Ice
      0x2084, // Poison Big Toss Ice
      0x2084, // Poison Big Toss Ice
      0x4084, // Poison Big Toss Lightning
      0x4084, // Poison Big Toss Lightning
      0x4084, // Poison Big Toss Lightning
      0x8084, // Poison Big Toss Fire
      0x8084, // Poison Big Toss Fire
      0x8084, // Poison Big Toss Fire
      0x0007, // Cat
      0x0007, // Cat
      0x0007, // Cat
      0x0107, // Cat Curse
      0x0207, // Cat Stone
      0x0407, // Cat Water
      0x0407, // Cat Water
      0x0407, // Cat Water
      0x0807, // Cat Dark
      0x0807, // Cat Dark
      0x0807, // Cat Dark
      0x1007, // Cat Holy
      0x1007, // Cat Holy
      0x1007, // Cat Holy
      0x2007, // Cat Ice
      0x2007, // Cat Ice
      0x2007, // Cat Ice
      0x4007, // Cat Lightning
      0x4007, // Cat Lightning
      0x4007, // Cat Lightning
      0x8007, // Cat Fire
      0x8007, // Cat Fire
      0x8007, // Cat Fire
      0x0011, // Normal Hit 1/6
      0x0011, // Normal Hit 1/6
      0x0011, // Normal Hit 1/6
      0x0411, // Hit 1/6 Water
      0x0411, // Hit 1/6 Water
      0x0411, // Hit 1/6 Water
      0x0811, // Hit 1/6 Dark
      0x0811, // Hit 1/6 Dark
      0x0811, // Hit 1/6 Dark
      0x0c11, // Hit 1/6 Dark Water
      0x0c11, // Hit 1/6 Dark Water
      0x0c11, // Hit 1/6 Dark Water
      0x1011, // Hit 1/6 Holy
      0x1011, // Hit 1/6 Holy
      0x1011, // Hit 1/6 Holy
      0x1411, // Hit 1/6 Holy Water
      0x1411, // Hit 1/6 Holy Water
      0x1411, // Hit 1/6 Holy Water
      0x1811, // Hit 1/6 Holy Dark
      0x1811, // Hit 1/6 Holy Dark
      0x1811, // Hit 1/6 Holy Dark
      0x2011, // Hit 1/6 Ice
      0x2011, // Hit 1/6 Ice
      0x2011, // Hit 1/6 Ice
      0x2411, // Hit 1/6 Ice Water
      0x2411, // Hit 1/6 Ice Water
      0x2411, // Hit 1/6 Ice Water
      0x2811, // Hit 1/6 Ice Dark
      0x2811, // Hit 1/6 Ice Dark
      0x2811, // Hit 1/6 Ice Dark
      0x3011, // Hit 1/6 Holy Ice
      0x3011, // Hit 1/6 Holy Ice
      0x3011, // Hit 1/6 Holy Ice
      0x4011, // Hit 1/6 Lightning
      0x4011, // Hit 1/6 Lightning
      0x4011, // Hit 1/6 Lightning
      0x4411, // Hit 1/6 Lightning Water
      0x4411, // Hit 1/6 Lightning Water
      0x4411, // Hit 1/6 Lightning Water
      0x4811, // Hit 1/6 Lightning Dark
      0x4811, // Hit 1/6 Lightning Dark
      0x4811, // Hit 1/6 Lightning Dark
      0x5011, // Hit 1/6 Holy Lightning
      0x5011, // Hit 1/6 Holy Lightning
      0x5011, // Hit 1/6 Holy Lightning
      0x6011, // Hit 1/6 Ice Lightning
      0x6011, // Hit 1/6 Ice Lightning
      0x6011, // Hit 1/6 Ice Lightning
      0x8011, // Hit 1/6 Fire
      0x8011, // Hit 1/6 Fire
      0x8011, // Hit 1/6 Fire
      0x8411, // Hit 1/6 Fire Water
      0x8411, // Hit 1/6 Fire Water
      0x8411, // Hit 1/6 Fire Water
      0x8811, // Hit 1/6 Fire Dark
      0x8811, // Hit 1/6 Fire Dark
      0x8811, // Hit 1/6 Fire Dark
      0x9011, // Hit 1/6 Holy Fire
      0x9011, // Hit 1/6 Holy Fire
      0x9011, // Hit 1/6 Holy Fire
      0xa011, // Hit 1/6 Ice Fire
      0xa011, // Hit 1/6 Ice Fire
      0xa011, // Hit 1/6 Ice Fire
      0xc011, // Hit 1/6 Lightning Fire
      0xc011, // Hit 1/6 Lightning Fire
      0xc011, // Hit 1/6 Lightning Fire
      0x0051, // Normal Cut 1/6
      0x0051, // Normal Cut 1/6
      0x0051, // Normal Cut 1/6
      0x0451, // Cut 1/6 Water
      0x0451, // Cut 1/6 Water
      0x0451, // Cut 1/6 Water
      0x0851, // Cut 1/6 Dark
      0x0851, // Cut 1/6 Dark
      0x0851, // Cut 1/6 Dark
      0x0c51, // Cut 1/6 Dark Water
      0x0c51, // Cut 1/6 Dark Water
      0x0c51, // Cut 1/6 Dark Water
      0x1051, // Cut 1/6 Holy
      0x1051, // Cut 1/6 Holy
      0x1051, // Cut 1/6 Holy
      0x1451, // Cut 1/6 Holy Water
      0x1451, // Cut 1/6 Holy Water
      0x1451, // Cut 1/6 Holy Water
      0x1851, // Cut 1/6 Holy Dark
      0x1851, // Cut 1/6 Holy Dark
      0x1851, // Cut 1/6 Holy Dark
      0x2051, // Cut 1/6 Ice
      0x2051, // Cut 1/6 Ice
      0x2051, // Cut 1/6 Ice
      0x2451, // Cut 1/6 Ice Water
      0x2451, // Cut 1/6 Ice Water
      0x2451, // Cut 1/6 Ice Water
      0x2851, // Cut 1/6 Ice Dark
      0x2851, // Cut 1/6 Ice Dark
      0x2851, // Cut 1/6 Ice Dark
      0x3051, // Cut 1/6 Holy Ice
      0x3051, // Cut 1/6 Holy Ice
      0x3051, // Cut 1/6 Holy Ice
      0x4051, // Cut 1/6 Lightning
      0x4051, // Cut 1/6 Lightning
      0x4051, // Cut 1/6 Lightning
      0x4451, // Cut 1/6 Lightning Water
      0x4451, // Cut 1/6 Lightning Water
      0x4451, // Cut 1/6 Lightning Water
      0x4851, // Cut 1/6 Lightning Dark
      0x4851, // Cut 1/6 Lightning Dark
      0x4851, // Cut 1/6 Lightning Dark
      0x5051, // Cut 1/6 Holy Lightning
      0x5051, // Cut 1/6 Holy Lightning
      0x5051, // Cut 1/6 Holy Lightning
      0x6051, // Cut 1/6 Ice Lightning
      0x6051, // Cut 1/6 Ice Lightning
      0x6051, // Cut 1/6 Ice Lightning
      0x8051, // Cut 1/6 Fire
      0x8051, // Cut 1/6 Fire
      0x8051, // Cut 1/6 Fire
      0x8451, // Cut 1/6 Fire Water
      0x8451, // Cut 1/6 Fire Water
      0x8451, // Cut 1/6 Fire Water
      0x8851, // Cut 1/6 Fire Dark
      0x8851, // Cut 1/6 Fire Dark
      0x8851, // Cut 1/6 Fire Dark
      0x9051, // Cut 1/6 Holy Fire
      0x9051, // Cut 1/6 Holy Fire
      0x9051, // Cut 1/6 Holy Fire
      0xa051, // Cut 1/6 Ice Fire
      0xa051, // Cut 1/6 Ice Fire
      0xa051, // Cut 1/6 Ice Fire
      0xc051, // Cut 1/6 Lightning Fire
      0xc051, // Cut 1/6 Lightning Fire
      0xc051, // Cut 1/6 Lightning Fire
    ]
    newType = typeList[Math.floor(rng() * Math.floor(typeList.length - 1))]
    return newType
  }

  function hexValueToDamageString(hexValue) {
    // Hit types can't be combined
    let hitTypes = {
      0: '',     // No Hit Box
      1: '',     // Hit 16%
      2: '',     // Hit
      4: '',     // Cut
      5: '',     // Cut 16%
      6: '',     // Cut Weak
      8: '30'    // Poison
    }

    // Hit effects can't be combined
    let hitEffects = {
      0: '',     // No Hit Box
      1: '',     // Ignore normal attack styles
      2: '',     // Hit Weak
      4: '',     // Big Toss
      6: '',     // Guard
      7: '23'    // Cat
    }

    // Damage Types CAN be combined
    let damageTypes = {
      0: '',     // None
      1: '28',   // Holy
      2: '29',   // Ice
      4: '2c',   // Lightning
      8: '26'    // Fire
    }

    // Special Types CAN be combined
    let specialTypes = {
      0: '',     // None
      1: '35',   // Curse
      2: '33',   // Stone
      4: '37',   // Water
      8: '24'    // Dark
    }

    let hitTypeValue = (hexValue >> 4) & 0xf
    let hitType = hitTypes[hitTypeValue]

    let hitEffectValue = hexValue & 0xf
    let hitEffect = hitEffects[hitEffectValue]

    let damageTypeValue = (hexValue >> 12) & 0xf
    let damageType = getStatType(damageTypes, damageTypeValue)

    let specialTypeValue = (hexValue >> 8) & 0xf
    let specialType = getStatType(specialTypes, specialTypeValue)

    return `${hitType}${hitEffect}${damageType}${specialType}`
  }

  function hexValueToDefenceString(hexValue) {
    // Hit types can't be combined
    let hitTypes = {
      0: '3f',   // No Resistance
      1: '',     // Hit 16%
      2: '03',   // Hit
      4: '0f',   // Cut
      5: '',     // Cut 16%
      6: '',     // Cut Weak
      8: '30'    // Poison
    }

    // Hit effects can't be combined
    let hitEffects = {
      0: '',     // No Hit Box
      1: '',     // Ignore normal attack styles
      2: '',     // Hit Weak
      4: '',     // Big Toss
      6: '',     // Guard
      7: '23'    // Cat
    }

    // Damage Types CAN be combined
    let damageTypes = {
      0: '',     // None
      1: '28',   // Holy
      2: '29',   // Ice
      4: '2c',   // Lightning
      8: '26'    // Fire
    }

    // Special Types CAN be combined
    let specialTypes = {
      0: '',     // None
      1: '35',   // Curse
      2: '33',   // Stone
      4: '37',   // Water
      8: '24'    // Dark
    }

    let hitTypeValue = (hexValue >> 4) & 0xf
    let hitType = hitTypes[hitTypeValue]

    let hitEffectValue = hexValue & 0xf
    let hitEffect = hitEffects[hitEffectValue]

    let damageTypeValue = (hexValue >> 12) & 0xf
    let damageType = getStatType(damageTypes, damageTypeValue)

    let specialTypeValue = (hexValue >> 8) & 0xf
    let specialType = getStatType(specialTypes, specialTypeValue)

    return `${hitType}${hitEffect}${damageType}${specialType}`
  }

  function getStatType(typeObj, value){
    let valuesForDamage = findRequiredNumbers(value, Object.keys(typeObj))
    // Sort them ascending
    valuesForDamage.sort(function(a, b) {
      return a - b
    })
    let valueType = ''
    for (value of valuesForDamage){
      valueType += typeObj[value]
    }
    return valueType
  }

  function applyenemyStatRandoPatches(rng, chaos) {
    const enemyStats = enemies.enemyStats
    const data = new checked()
    // Patch the enemy stats being randomized
    // enemy offset addr
    let offset
    // the offset converted to hex
    let hexOffset
    // The starting HP amount
    let statHp
    // The adjusted HP amount
    let newHp
    // The starting attack amount
    let statAtk
    // The adjusted attack amount
    let newAtk
    // The starting defense amount
    let statDef
    // The adjusted defense amount
    let newDef
    // Tracks the disclosure card contents before they are
    // applied to the name of the enemy
    let disclosureCard
    // The new damage type for an attack
    let newAtkType
    // The new damage type for weakness stat
    let newWeakType
    // The new damage type for resist stat
    let newResistType
    // The new damage type for Guard / Absorb stat
    let newImmuneType
    // this is a holding spot for re-formatting before
    // inclusion into the main disclosure
    let newDisclosure
    // Adding new disclosure info for the weakness resist
    let newResistDisclosure
    // The counter for iterating through child entities of an enemy
    let childIter
    // Stores the type of variable returned for 'children' flag
    let childrenType
    // Randomizing the elements of certain boss 
    let bossChildAtkType
    let newHpMod
    let newAtkMod
    let newDefMod

    enemyStats.forEach(function(enemy) {
      // obtain the HP value from the enemy data
      statHp = enemy.hpValue
      // obtain the Atk value from the enemy data
      statAtk = enemy.atkValue
      // obtain the Def value from the enemy data
      statDef = enemy.defValue

      // console.log(enemy.index + ' ' + enemy.name)

      // select a random % between 25% and 200%
      newHpMod = ((Math.floor(rng() * 175) +25)/ 100)
      // Randomly adjust by 25%-200%
      newHp = enemyNumStatRand(newHpMod,statHp)
      // Write the HP
      data.writeShort(enemy.hpOffset, newHp)
      switch (enemy.index) {
      case 27:
        // special condition for Merman
        // HP = 10
        statHp = 10
        // Randomize HP
        newHp = enemyNumStatRand(newHpMod, statHp)
        // Assign the new HP value
        data.writeShort(0x0b5ce4, newHp)
        break
      case 14:
        // special condition for Flying Zombie
        // HP = 190
        statHp = 190
        // Randomize HP
        newHp = enemyNumStatRand(newHpMod, statHp)
        // Assign the new HP value
        data.writeShort(0x0b5ab4, newHp)
        break
      case 45:
        // special condition for Bone ark
        // HP = 140
        statHp = 140
        // Randomize HP
        newHp = enemyNumStatRand(newHpMod, statHp)
        // Assign the new HP value
        data.writeShort(0x0b60bc, newHp)
        break
      case 158:
        // special condition for Corpse weed
        // HP = 20
        statHp = 20
        // Randomize HP
        newHp = enemyNumStatRand(newHpMod, statHp)
        // Assign the new HP value
        data.writeShort(0x0b74c4, newHp)
        break
      case 161:
        // special condition for venus weed
        // HP = 500
        statHp = 500
        // Randomize HP
        newHp = enemyNumStatRand(newHpMod, statHp)
        // Assign the new HP value
        data.writeShort(0x0b753c, newHp)
        break
      case 392:
        // special condition for blue venus weed
        // HP = 500
        statHp = 550
        // Randomize HP
        newHp = enemyNumStatRand(newHpMod, statHp)
        // Assign the new HP value
        data.writeShort(0x0b9e14, newHp)
        break
      }

      // select a random % between 25% and 200%
      newAtkMod = ((Math.floor(rng() * 175) + 25) / 100)
      // Randomly adjust by 25%-200%
      newAtk = enemyNumStatRand(newAtkMod, statAtk)
      // Write the Atk
      data.writeShort(enemy.atkOffset, newAtk)
      switch (enemy.index) {
      case 379:
        // special condition for Dracula
        // Hand attack = 70
        statAtk = 70
        // Randomize Hand attack
        newAtk = enemyNumStatRand(newAtkMod, statAtk)
        // Assign the new attack value
        data.writeShort(0x0b9c0e, newAtk)
        break
      case 27:
        // special condition for Merman
        // Hand attack = 70
        statAtk = 14
        // Randomize Hand attack
        newAtk = enemyNumStatRand(newAtkMod, statAtk)
        // Assign the new attack value
        data.writeShort(0x0b5ce6, newAtk)
        break
      case 14:
        // special condition for Flying Zombie
        // Hand attack = 37
        statAtk = 37
        // Randomize Hand attack
        newAtk = enemyNumStatRand(newAtkMod, statAtk)
        // Assign the new attack value
        data.writeShort(0x0b5ab6, newAtk)
        break
      case 45:
        // special condition for Bone ark
        // Hand attack = 20
        statAtk = 20
        // Randomize Hand attack
        newAtk = enemyNumStatRand(newAtkMod, statAtk)
        // Assign the new attack value
        data.writeShort(0x0b60be, newAtk)
        break
      case 158:
        // special condition for Corpse weed
        // Hand attack = 20
        statAtk = 20
        // Randomize Hand attack
        newAtk = enemyNumStatRand(newAtkMod, statAtk)
        // Assign the new attack value
        data.writeShort(0x0b74c6, newAtk)
        break
      case 161:
        // special condition for venus weed
        // Hand attack = 28
        statAtk = 28
        // Randomize Hand attack
        newAtk = enemyNumStatRand(newAtkMod, statAtk)
        // Assign the new attack value
        data.writeShort(0x0b753e, newAtk)
        break
      case 392:
        // special condition for blue venus weed
        // Hand attack = 28
        statAtk = 45
        // Randomize Hand attack
        newAtk = enemyNumStatRand(newAtkMod, statAtk)
        // Assign the new attack value
        data.writeShort(0x0b9e16, newAtk)
        break
      }

      // select a random % between 25% and 200%
      newDefMod = ((Math.floor(rng() * 175) + 25) / 100)
      // Randomly adjust by 25%-200%
      newDef = enemyNumStatRand(newDefMod, statDef)
      // Write the Def
      data.writeShort(enemy.defOffset, newDef)
      switch (enemy.index) {
      case 379:
        // special condition for Dracula
        // Hand defense = 20
        statDef = 20
        // Randomize Hand defense
        newDef = enemyNumStatRand(newDefMod, statDef)
        // Assign the new defense value
        data.writeShort(0x0b9c12, newDef)
        break
      case 27:
        // special condition for Merman
        // Defense = 1
        statDef = 1
        // Randomize defense
        newDef = enemyNumStatRand(newDefMod, statDef)
        // Assign the new defense value
        data.writeShort(0x0b5ce6, newDef)
        break
      case 14:
        // special condition for Flying Zombie
        // Defense = 10
        statDef = 10
        // Randomize defense
        newDef = enemyNumStatRand(newDefMod, statDef)
        // Assign the new defense value
        data.writeShort(0x0b5aba, newDef)
        break
      case 45:
        // special condition for Bone ark
        // Defense = 2
        statDef = 2
        // Randomize defense
        newDef = enemyNumStatRand(newDefMod, statDef)
        // Assign the new defense value
        data.writeShort(0x0b60c2, newDef)
        break
      case 158:
        // special condition for corpse weed
        // Defense = 1
        statDef = 1
        // Randomize defense
        newDef = enemyNumStatRand(newDefMod, statDef)
        // Assign the new defense value
        data.writeShort(0x0b74ca, newDef)
        break
      case 161:
        // special condition for venus weed
        // Defense = 1
        statDef = 1
        // Randomize defense
        newDef = enemyNumStatRand(newDefMod, statDef)
        // Assign the new defense value
        data.writeShort(0x0b7542, newDef)
        break
      case 392:
        // special condition for blue venus weed
        // Defense = 1
        statDef = 1
        // Randomize defense
        newDef = enemyNumStatRand(newDefMod, statDef)
        // Assign the new defense value
        data.writeShort(0x0b9e1a, newDef)
        break
      }

      // Select a random attack type
      newAtkType = enemyAtkTypeStatRand(rng)
      // Write the attack type
      data.writeShort(enemy.atkTypeOffset, newAtkType)
      switch (enemy.index) {
      case 279:
        // special condition for Dracula
        // Assign the new attack type
        data.writeShort(0x0b9c10, newAtkType)
        break
      case 246:
        // Special case for axe knights
        // Assign the new attack type to the Green Axe Knights as well
        data.writeShort(0x0b9f08, newAtkType)
        break
      case 146:
        // special condition for Dhuron
        // Assign the new attack type
        data.writeShort(0x0b72e8, newAtkType)
        break
      }
      childrenType = typeof enemy.children
      if (childrenType !== 'undefined') {
        // Start the process of assigning the new damage type
        // to the child entities of an enemy
        // Minimum jump will be 0x28 which is 40 in dec. 1 * 40
        childIter = 1
        // now we're writing to the offset set to 0x28 * [ordinal of children]
        // plus the base address
        offset = enemy.atkTypeOffset + (childIter * 0x28)
        // make this a while loop so that it should include the max
        while (childIter <= enemy.children) {
          // TODO: Why are these hardcoded numbers and not constants????
          // Certain bosses will have non-uniform attack elements
          const bosses = [
            55,
            71,
            233,
            253,
            287,
            296,
            300,
            307,
            324,
            342,
            351,
            356,
            372,
            379,
          ]
          if (bosses.includes(enemy.index) || chaos === true) {
            // Establish a new attack type for each child
            bossChildAtkType = enemyAtkTypeStatRand(rng)
            // make sure that new attack elements are used for
            // all children by writing
            data.writeShort(offset, bossChildAtkType)
            // advance offset by 0x28
            offset += 0x28
            // advance the iteration once every time this loops
            childIter++
          } else {
            // Normal enemies will have their other attacks share
            // a type with their body
            // make sure that the same attack element is used
            // for all children by writing
            data.writeShort(offset, newAtkType)
            // advance offset by 0x28
            offset += 0x28
            // advance the iteration once every time this loops
            childIter++
          }
        }
      }

      // Select a random weakness type
      newWeakType = enemyWeakTypeStatRand(rng)
      // Write the weakness type
      data.writeShort(enemy.weakOffset, newWeakType)
      switch (enemy.index) {
      case 379:
        // special condition for Dracula
        // Assign the new weakness type
        data.writeShort(0x0b9c16, newWeakType)
        break
      case 27:
        // special condition for Merman
        // Assign the new weakness type
        data.writeShort(0x0b5cee, newWeakType)
        break
      case 14:
        // special condition for Flying Zombie
        // Assign the new weakness type
        data.writeShort(0x0b5abe, newWeakType)
        break
      case 45:
        // special condition for Bone ark
        // Assign the new weakness type
        data.writeShort(0x0b60c6, newWeakType)
        break
      case 158:
        // special condition for Corpse weed
        // Assign the new weakness type
        data.writeShort(0x0b74ce, newWeakType)
        break
      case 161:
        // special condition for venus weed
        // Assign the new weakness type
        data.writeShort(0x0b7546, newWeakType)
        break
      case 392:
        // special condition for blue venus weed
        // Assign the new weakness type
        data.writeShort(0x0b9e1e, newWeakType)
        break
      }

      // Select a random resist type
      newResistType = halfChanceElementRando(rng)
      // resist / immunity overlap removal
      while (newResistType === newWeakType) {
        newResistType = halfChanceElementRando(rng)
      }
      // Write the resist type
      data.writeShort(enemy.resistOffset, newResistType)
      switch (enemy.index) {
      case 379:
        // special condition for Dracula
        // Assign the new resist type
        data.writeShort(0x0b9c18, newResistType)
        break
      case 27:
        // special condition for Merman
        // Assign the new weakness type
        data.writeShort(0x0b5cf0, newResistType)
        break
      case 14:
        // special condition for Flying Zombie
        // Assign the new weakness type
        data.writeShort(0x0b5ac0, newResistType)
        break
      case 45:
        // special condition for Bone ark
        // Assign the new weakness type
        data.writeShort(0x0b60c8, newResistType)
        break
      case 158:
        // special condition for Corpse weed
        // Assign the new weakness type
        data.writeShort(0x0b74d0, newResistType)
        break
      case 161:
        // special condition for venus weed
        // Assign the new weakness type
        data.writeShort(0x0b7548, newResistType)
        break
      case 392:
        // special condition for blue venus weed
        // Assign the new weakness type
        data.writeShort(0x0b9e20, newResistType)
        break
      }

      // create a new code for disclosure card based on weakness value
      switch (newResistType) {
      case 0:
        newResistDisclosure = '3f'
      case 8192:
        newResistDisclosure = '03'
      case 16384:
        newResistDisclosure = '0f'
      }

      // select a random number between 0, 1 to choose which we use
      // between guard, absorb
      let resIndex = Math.floor(rng() * 100)
      resIndex = isEven(resIndex)
      // start selection and execution process based on teh random selection
      if (!resIndex) {
        // Goto guard
        offset = enemy.guardOffset
        // Select a random guard type
        newImmuneType = halfChanceElementRando(rng)
        // weakness / immunity overlap removal
        while (newImmuneType === newWeakType) {
          newImmuneType = halfChanceElementRando(rng)
        }
        // Write the guard type
        data.writeShort(offset, newImmuneType)
        switch (enemy.index) {
        case 379:
          // special condition for Dracula
          // Assign the new guard type
          data.writeShort(0x0b9c1a, newImmuneType)
          break
        case 27:
          // special condition for Merman
          // Assign the new weakness type
          data.writeShort(0x0b5cf2, newImmuneType)
          break
        case 14:
          // special condition for Flying zombie
          // Assign the new weakness type
          data.writeShort(0x0b5ac2, newImmuneType)
          break
        case 45:
          // special condition for Bone ark
          // Assign the new weakness type
          data.writeShort(0x0b60ca, newImmuneType)
          break
        case 158:
          // special condition for corpse weed
          // Assign the new weakness type
          data.writeShort(0x0b74d2, newImmuneType)
          break
        case 161:
          // special condition for venus weed
          // Assign the new weakness type
          data.writeShort(0x0b754a, newImmuneType)
          break
        case 392:
          // special condition for blue venus weed
          // Assign the new weakness type
          data.writeShort(0x0b9e22, newImmuneType)
          break
        }
        // remove absorbs
        data.writeShort(enemy.absorbOffset,  0x0000)
      } else {
        // Goto absorb
        offset = enemy.absorbOffset
        // Select a random absorb type
        newImmuneType = halfChanceElementRando(rng)
        // weakness / immunity overlap removal
        while (newImmuneType === newWeakType) {
          newImmuneType = halfChanceElementRando(rng)
        }
        // Write the absorb type
        data.writeShort(offset, newImmuneType)
        switch (enemy.index) {
        case 379:
          // special condition for Dracula
          // Assign the new absorb type
          data.writeShort(0x0b9c1c, newImmuneType)
          break
        case 27:
          // special condition for Merman
          // Assign the new weakness type
          data.writeShort(0x0b5cf4, newImmuneType)
          break
        case 14:
          // special condition for Flying zombie
          // Assign the new weakness type
          data.writeShort(0x0b5ac4, newImmuneType)
          break
        case 45:
          // special condition for Bone ark
          // Assign the new weakness type
          data.writeShort(0x0b60cc, newImmuneType)
          break
        case 158:
          // special condition for Corpse weed
          // Assign the new weakness type
          data.writeShort(0x0b74d4, newImmuneType)
          break
        case 161:
          // special condition for venus weed
          // Assign the new weakness type
          data.writeShort(0x0b754c, newImmuneType)
          break
        case 392:
          // special condition for blue venus weed
          // Assign the new weakness type
          data.writeShort(0x0b9e24, newImmuneType)
          break
        }
        // remove immunities
        data.writeShort(enemy.guardOffset, 0x0000)
      }

      // start the Disclosure with the attack elements by indicating a sword.
      disclosureCard = 'f0'
      newDisclosure = hexValueToDamageString(newAtkType)
      if (newDisclosure.startsWith('05')) {
        // if the attack type is a 16% hit or cut, use %dam indicator
        replaceTextAtIndex(newDisclosure,'00', 0)
        // if the % is used, space out the %
        disclosureCard += '05'
      } else if (newDisclosure.startsWith('3f')) {
        // if the attack was negated by becoming no hitbox or guard,
        // use no-hit indicator
        replaceTextAtIndex(newDisclosure,'00', 0)
        // if the % is used, space out the _
        disclosureCard += '3f'
      } else if (newAtk > statAtk) {
        // Determine the direction of the arrow based on the
        // attack stat differences
        disclosureCard += 'e2'
      } else {
        disclosureCard += 'e6'
      }
      // continue the Disclosure with the defense elements by
      // indicating a shield.
      disclosureCard += newDisclosure + 'f1'
      if (((newHpMod + newDefMod) / 2) > 1) {
        // Determine the direction of the arrow based on the
        // attack stat differences
        disclosureCard += 'e2'
      } else {
        disclosureCard += 'e6'
      }
      // create a new code for disclosure card based on weakness value
      newDisclosure = hexValueToDefenceString(newWeakType).slice(-2)
      disclosureCard += newDisclosure
      // create a new code for disclosure card based on Resist value
      newDisclosure = hexValueToDefenceString(newResistType).slice(-2)
      disclosureCard += newDisclosure
      // This is already selected above between guard and absorb
      if (!resIndex) {
        // Process if Guard
        // add final character to Disclosure Card 3
        disclosureCard += 'f7'
        // indicate that this is a guard
        newDisclosure = hexValueToDefenceString(newImmuneType).slice(-2)
        // adds indicators to tell the player what guard the monster has
        disclosureCard += newDisclosure
      } else {
        // Process if Absorb
        // add final character to Disclosure Card 3
        disclosureCard += 'f6'
        // indicate that this is an absorb ex: é↓#!HLâ↑I/FàS (11)
        newDisclosure = hexValueToDefenceString(newImmuneType).slice(-2)
        // adds indicators to tell the player what absorb the monster has
        disclosureCard += newDisclosure
      }
      // cap the label
      disclosureCard += 'ff'
      // add zeroes to space out different names from before
      while (disclosureCard.length < 24) {
        disclosureCard += '00'
      }
      // exclude enemies who cannot have new name data written
      // TODO: Why are these hard-coded numbers instead of constants???
      if ([55,295,356,379].includes(enemy.index)) {
      } else {
        // pull enemy name location in BIN
        offset = enemy.newNameText
        // write 1 byte at a time
        for (let i = 0; i < disclosureCard.length; i += 2) {
          const twoChars = '0x' + disclosureCard.slice(i, i + 2)
          offset = data.writeChar(offset, twoChars)
        }
      }
      // Change the reference for the name to match the new address
      // for the disclosure.
      data.writeWord(enemy.nameOffset, enemy.newNameReference)
    })

    // move to writing normal / extra name content
    offset = 0x0f6138
    // identify what to write: 'Dracula Galamoth Immune All Good Luck'
    let normalNames =
        '0024524143554C41FF'
        + '0027414C414D4F5448FF'
        + '00F700214C4CFF'
        + '00274F4F44002C55434BFF00'

    // write 1 byte at a time
    for (let i = 0; i < normalNames.length; i += 2) {
      const twoChars = '0x' + normalNames.slice(i, i + 2)
      offset = data.writeChar(offset, twoChars)
    }

    // Fix Stone Skull reference
    offset = 0x0b9ca8
    // Shows Immune All
    data.writeWord(offset, 0x800e0cf4)

    // fix Merman Name reference
    offset = 0x0b5ce0
    // Make both mermen use the same name
    data.writeWord(offset, 0x800e0c5c)

    // fix Flying zombie Name reference
    offset = 0x0b5ab0
    // Make both halves use the same name
    data.writeWord(offset, 0x800e0c98)

    // fix Bone ark Name reference
    offset = 0x0b60b8
    // Make both Bone ark sections use the same name
    data.writeWord(offset, 0x800e0bfc)
    
    // fix corpse weed Name reference
    offset = 0x0b74c0
    // Make both corpse weed use the same name
    data.writeWord(offset, 0x800e092c)

    // fix venus weed Name reference
    offset = 0x0b7538
    // Make both venus weed use the same name
    data.writeWord(offset, 0x800e0920)

    // fix blue venus weed Name reference
    offset = 0x0b9e10
    // Make both blue venus weed use the same name
    data.writeWord(offset, 0x800e05e4)

    // summon the faerie scroll force on locations
    const faerieScrollForceAddresses = constants.faerieScrollForceAddresses

    faerieScrollForceAddresses.forEach(function(address) {
      // Faerie Scroll is forced 'on'
      const forceOn = 0x34020003
      // replace the line after with a 'nop' that negates the
      // other half of the data move to r2
      const forceNop = 0x00000000
      offset = address

      // Overwrite the first half of the movbp instr
      offset = data.writeWord(offset, forceOn)
      // Overwrite the second half of the movbp instr
      data.writeWord(offset, forceNop)
    })

    return data
  }

  function applyElemChaosPatches(rng) {
    const data = new checked()
    const handItems = equipment.handItems
    const wearItems = equipment.wearableItems
    const specials = equipment.weaponSpecials
    const spellsArr = spells
    let offset
    let newElem // first weapon element offset
    let weakElem
    let resistElem
    let guardElem
    let absorbElem

    handItems.forEach(function(item) {
      // console.log(item.index + ' ' + item.itemName)
      // assign a new element
      newElem = weaponElemRando(rng)
      // special circumstance where we re-roll cut and bludgeon off of shields
      if (item.categoryHex === 0x09) {
        while ([0x0040, 0x0020].includes(newElem)) {
          newElem = weaponElemRando(rng)
        }
      }
      offset = item.elementOffset
      // write the new elemental value
      data.writeShort(offset, newElem)
    })

    // This process will randomize wearable items
    // weak / resist / guard / absorb. It is intended that we will have very
    // few absorbs compared to anything else by the nature of the fact that
    // it is the last thing rolled. Each of these has a 50% chance to be nothing
    // each time it is rolled, so if it initially rolls something that is the
    // same as a previous element then it has another 66%/50%/66%/75% chance to
    // roll nothing. This also means that Alucard will invariably become weak to
    // more things.
    
    // start the randomization process for armor, helms, capes, and rings to
    // have random attributes.
    wearItems.forEach(function(item) {
      // console.log(item.index + ' ' + item.itemName)
      // Assign a random element to potentially be weak to
      weakElem = thirdChanceElementRando(rng)
      offset = item.elemWeakOffset
      // Commit writes
      data.writeShort(offset, weakElem)

      // initial randomization of resist
      resistElem = halfChanceElementRando(rng)
      // don't re-randomize if resist is nothing
      if (resistElem !== 0x0000) {
        // If it's not nothing, then change what it is if it's the same as weak
        while ([weakElem].includes(resistElem)) {
          resistElem = halfChanceElementRando(rng)
        }
      }
      offset = item.elemResistOffset
      // Commit writes
      data.writeShort(offset, resistElem)

      // initial randomization of guard
      guardElem = thirdChanceElementRando(rng)
      // don't re-randomize if guard is nothing
      if (guardElem !== 0x0000) {
        // If it's not nothing, then change what it is if it's the same as
        // anything before
        while ([weakElem, resistElem].includes(guardElem)) {
          guardElem = halfChanceElementRando(rng)
        }
      }
      offset = item.elemGuardOffset
      // Commit writes
      data.writeShort(offset, guardElem)

      // initial randomization of absorb
      absorbElem = quarterChanceElementRando(rng)
      // don't re-randomize if guard is nothing
      if (absorbElem !== 0x0000) {
        // If it's not nothing, then change what it is if it's the same
        // as anything before
        while ([weakElem, resistElem, guardElem].includes(absorbElem)) {
          absorbElem = halfChanceElementRando(rng)
        }
      }
      offset = item.elemAbsorbOffset
      // Commit writes
      data.writeShort(offset, absorbElem)
    })

    // cycle through spells (and familiar and xform damages)
    spellsArr.forEach(function(spell) {
      // console.log(spell.spellName)
      // identify new element
      newElem = weaponElemRando(rng)
      // assign offset to update
      offset = spell.spellElementOffset
      // Commit writes
      data.writeShort(offset, newElem)
    })

    // cycle through spells (and familiar and xform damages)
    subWeapons.forEach(function(subWea) {
      // console.log(subWea.subWeaName)
      // identify new element
      newElem = weaponElemRando(rng)
      // assign offset to update
      offset = subWea.elemOffset
      // Commit writes
      data.writeShort(offset, newElem)
    })

    // cycle through weapon specials (and shield spells)
    specials.forEach(function(special) {
      // console.log(special.itemName)
      // identify new element
      newElem = weaponElemRando(rng)
      // assign offset to update
      offset = special.elementOffset
      // Commit writes
      data.writeShort(offset,newElem)
    })

    return data
  }

  function applyShopPriceRandoPatches(rng) {
    const shopItemsData = constants.shopItemsData
    const data = new checked()
    // Patch the shop prices being randomized
    let oldItemPrice
    let newItemPrice
    let itemShuffArray = []
    
    // Randomize the price to be 50% - 150% of the original price
    shopItemsData.forEach(function(item) {
      // pull the base decimal value of the price
      oldItemPrice = item.itemPriceD
      // randomize the price using a function and oputput into hex
      newItemPrice = itemPriceStatRand(rng, oldItemPrice)

      // store the new price in a temp array
      itemShuffArray.push(newItemPrice)
    })

    // Randomly shuffle the list of prices
    itemShuffArray = shuffle(rng, itemShuffArray)

    // cycle through the item list and pull the last shuffled price
    // from the tmp array and write it.
    shopItemsData.forEach(function(item) {
      data.writeWord(item.priceAddress,itemShuffArray.pop())
    })

    return data
  }
	
  function applyStartRoomRandoPatches(rng, castleFlag) {
    const castleOneRoomData = constants.startRoomData.filter(function(room) {
      return room.stage < 0x20
    })
    const castleTwoRoomData = constants.startRoomData.filter(function(room) {
      return room.stage >= 0x20
    })
    const data = new checked()
    // Patch the starting room being randomized
    let offset
    let newWrite
    let randRoomId

    // If castleFlag == 0x01, then use the 1st castle room data
    // If castleFlag == 0x10, then use the 2nd castle room data
    // If castleFlag == 0x11, then use the combined room data
    let startRoomData = constants.startRoomData
    if(castleFlag === 0x01) {
      startRoomData = castleOneRoomData
    } else if(castleFlag === 0x10) {
      startRoomData = castleTwoRoomData
    }

    // Select a starting room at random
    randRoomId = Math.floor(rng() * Math.floor(startRoomData.length))

    // Debug Messages
    // if(options.startRoomRandoMode){
    //   console.log('Starting Room Rando 1st Castle on!')
    // }

    // if(options.startRoomRando2ndMode){
    //   console.log('Starting Room Rando 2nd Castle on!')
    // }

    // console.log('Last Room in Data is: id = '
    // + startRoomData[startRoomData.length - 1].id + ' : '
    // + startRoomData[startRoomData.length - 1].comment)
    // End of Debug Messages
    
    // Old debug code
    // while (startRoomData[randRoomId].id === undefined
    //        || startRoomData[randRoomId].xyWrite === undefined
    //        || startRoomData[randRoomId].roomWrite === undefined
    //        || startRoomData[randRoomId].stageWrite === undefined
    // ){
    //   // re-roll undefined seeds
    //   randRoomId = Math.floor(
    //     rng() * Math.floor(startRoomData.length - 1)
    //   )
    // }

    // 2nd Castle Use Gravity Boots & Leap Stone until leaving
    // patch by: MottZilla
    // Basic operation:
    // Hooks check for relic when using gravity boots/leap stone so we can
    // add another condition.
    // If Zone == 2nd Castle and Two specific Map tiles have not been visited,
    // behave as though we have the relic.
    // The two map tiles are the Keep Teleporter and the Library Card
    // destination tile.
    if (startRoomData[randRoomId].stage >= 0x20) {
      // Code Block
      offset = 0xf0230
      offset = data.writeWord(offset, 0x3c028009)
      offset = data.writeWord(offset, 0x8c4274a0)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x30420020)
      offset = data.writeWord(offset, 0x10400010)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x3c028007)
      offset = data.writeWord(offset, 0x9042bbfb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x30420001)
      offset = data.writeWord(offset, 0x1440000a)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x3c028007)
      offset = data.writeWord(offset, 0x9042bcc0)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x30420004)
      offset = data.writeWord(offset, 0x14400004)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x34020001)
      offset = data.writeWord(offset, 0x03e00008)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x0803f8ea)
      offset = data.writeWord(offset, 0x00000000)
      
      // Hooks
      offset = 0x12c7b0
      data.writeShort(offset, 0x6e6e)
      offset = 0x12cb00
      data.writeShort(offset, 0x6e6e)
      // Disable Richter Cutscene
      offset = 0x5641220
      offset = data.writeWord(offset, 0x34020001)
      offset = data.writeWord(offset, 0x00000000)

      // Patch Zone with Hatch Entity (required for 2nd to work)
      offset = 0x4ba934c
      offset = data.writeWord(offset, 0x34040020)  // mov r4,20h
      offset = data.writeWord(offset, 0x3c058009)  // mov r5,80090000h
      offset = data.writeWord(offset, 0xaca474a0)  // mov [r5+74a0h],r4
      offset = data.writeWord(offset, 0xa6000026)  // movh [r16+26h], 0
      offset = data.writeWord(offset, 0xae000028)  // mov [r16+28h], 0
      offset = data.writeWord(offset, 0x0c03c848)  // call 800F2120h
      offset = data.writeWord(offset, 0x00000000)  // nop
      offset = data.writeWord(offset, 0x3c058013)  // mov r5,80130000h
      offset = data.writeWord(offset, 0x34a5aed0)  // or r5, 0AED0h
      offset = data.writeWord(offset, 0xaca00000)  // mov [r5], 0
      offset = data.writeWord(offset, 0x0806e92b)  // jmp 801BA4ACh
      offset = data.writeWord(offset, 0x00000000)  // nop
    }

    offset = 0x4b6ab0c
    // Setting up the CD room
    offset = data.writeWord(offset, 0x28042804)
    offset = data.writeWord(offset, 0x34000015)
    offset = data.writeWord(offset, 0x28052805)
    data.writeWord(offset, 0x0000ff64)

    offset = 0x4b66a44
    offset = data.writeChar(offset, 0x04)
    offset = data.writeChar(offset, 0x4a)
    offset = data.writeChar(offset, 0x00)
    offset = data.writeChar(offset, 0x41)
    data.writeChar(offset, 0x64)

    // console.log(
    //   'randRoomId = ' + randRoomId
    //   + ', Room id = ' + startRoomData[randRoomId].id
    //   + ' Desc:' + startRoomData[randRoomId].comment
    // )

    // change the destination
    offset = 0xae95c
    // Write X,Y Position
    newWrite = startRoomData[randRoomId].xyWrite
    offset = data.writeWord(offset,newWrite)

    //console.log(numToHex(newWrite,8))

    // Write Rooms Used
    newWrite = startRoomData[randRoomId].roomWrite
    offset = data.writeWord(offset,newWrite)

    //console.log(numToHex(newWrite,8))

    // Write destination stage Used
    newWrite = startRoomData[randRoomId].stageWrite
    offset = data.writeShort(offset,newWrite)

    //console.log(numToHex(newWrite,4))

    switch (startRoomData[randRoomId].stageWrite) {
      case 0x03:
      case 0x05:
        // Solve soft lock if player starts near Room 0 in Abandoned Mines
        offset = 0x45f55a2
        offset = data.writeChar(offset, 0x42)
        data.writeChar(offset, 0x03)

        // Solve soft lock if player starts near Room 0 in Abandoned Mines
        offset = 0x45f52a2
        offset = data.writeChar(offset, 0x42)
        data.writeChar(offset, 0x03)

        // Solve soft lock if player starts near Room 0 in Abandoned Mines
        offset = 0x45f5142
        offset = data.writeChar(offset, 0x42)
        data.writeChar(offset, 0x03)

        // Solve soft lock if player starts near Room 0 in Abandoned Mines
        offset = 0x45f4eec
        offset = data.writeChar(offset, 0x42)
        data.writeChar(offset, 0x03)

        // Solve soft lock if player starts near Room 3 in Abandoned Mines
        offset = 0x45f67bc
        offset = data.writeChar(offset, 0x67)
        offset = data.writeChar(offset, 0x00)
        offset = data.writeChar(offset, 0x68)
        data.writeChar(offset, 0x00)

        // Solve soft lock if player starts near Room 3 in Abandoned Mines
        offset = 0x45f65dc
        data.writeChar(offset, 0x23)
        
        // Solve soft lock if player starts near Room 3 in Abandoned Mines
        offset = 0x45f655a
        offset = data.writeChar(offset, 0x68)
        data.writeChar(offset, 0x00)

        // Solve soft lock if player starts near Room 3 in Abandoned Mines
        offset = 0x45f64dc
        offset = data.writeChar(offset, 0x42)
        data.writeChar(offset, 0x03)

        // Solve soft lock if player starts near Room 3 in Abandoned Mines
        offset = 0x45f644e
        offset = data.writeChar(offset, 0x67)
        offset = data.writeChar(offset, 0x00)
        offset = data.writeChar(offset, 0x68)
        data.writeChar(offset, 0x00)

        // Solve soft lock if player starts near Room 3 in Abandoned Mines
        offset = 0x45f6168
        offset = data.writeChar(offset, 0xda)
        data.writeChar(offset, 0x01)

        // Solve soft lock if player starts near Room 8 in Abandoned Mines
        data.writeWord(0x45f8de2, 0x03430342)
        data.writeShort(0x45f8a92, 0x0342)
        data.writeShort(0x45f897c, 0x0343)
        data.writeWord(0x45f879a, 0x03430342)
        break
      case 0x06:
        // Patch Colosseum - Royal Chapel shortcut
        offset = 0x0440100c
        offset = data.writeWord(offset, 0x34020001)
        offset = data.writeWord(offset, 0x00000000)
        offset = 0x04401100
        offset = data.writeWord(offset, 0x34020001)
        offset = data.writeWord(offset, 0x00000000)
        // Patch Jewel of Open Door to Alchemy
        offset = 0x54b41f3
        offset = data.writeChar(offset, 0x01)
        break
      case 0x0b:
        offset = 0x0563e4c0
        offset = data.writeWord(offset, 0x34020001)
        data.writeWord(offset, 0x00000000)

        data.writeWord(0x0563e7a8, 0x34020001)
        data.writeWord(0x0563ebcc, 0x34020001)
        data.writeWord(0x0563ea20, 0x34020001)
        data.writeWord(0x0563ec40, 0x34020001)
    }

    return data
  }

  function applyDominoPatches() {
    const data = new checked()
    let offset
    
    offset = 0x119128
    offset = data.writeWord(offset, 0x34020100) // mov r2,100h
    offset = data.writeWord(offset, 0x03e00008) // ret
    offset = data.writeWord(offset, 0x00000000) // nop

    // Alternate between Rare and Uncommon Drops based on Kill Count - MottZilla
    offset = 0x119188 				// PSX MainRam 800FF4C0h
    offset = data.writeWord(offset, 0x3c068009) // mov r6,80090000h
    offset = data.writeWord(offset, 0x34c67bf4) // or r6,7BF4h
    offset = data.writeWord(offset, 0x8cc20000) // mov r2,[r6]
    offset = data.writeWord(offset, 0x00000000) // nop
    offset = data.writeWord(offset, 0x30420001) // and r2,1h
    offset = data.writeWord(offset, 0x14400004) // jnz r2,800FF4E8h
    offset = data.writeWord(offset, 0x00000000) // nop
    offset = data.writeWord(offset, 0x34020020) // mov r2,20h
    offset = data.writeWord(offset, 0x0803fd7a) // jmp 800FF5E8h
    offset = data.writeWord(offset, 0x00000000) // nop
    offset = data.writeWord(offset, 0x34020040) // mov r2,40h
    offset = data.writeWord(offset, 0x0803fd7a) // jmp 800FF5E8h
    offset = data.writeWord(offset, 0x00000000) // nop

    return data
  }

  function applyRLBCPatches() {
    const data = new checked()
    let offset
    
    // Patch the reverse library card function
    // Hook to our new LBC function
    offset = 0x12b534
    // No 'nop' instr needed as it's already a call
    data.writeWord(offset, 0x0c02622f)
    // Update description
    offset = 0xf1de8
    offset = data.writeWord(offset, 0x65766552)
    offset = data.writeWord(offset, 0x62697372)
    offset = data.writeWord(offset, 0x6c20656c)
    offset = data.writeWord(offset, 0x61726269)
    offset = data.writeWord(offset, 0x63207972)
    offset = data.writeWord(offset, 0x20647261)
    offset = data.writeWord(offset, 0x73756d81)
    offset = data.writeWord(offset, 0x006e8165)
    // Update Name
    data.writeShort(0xf1e14, 0xffe6)

    return data
  }

  function applyResistToImmunePotionsPatches() {
    // Written By: MottZilla
    // Changes Resist Potions to grant immunity and gives
    // i-frames like Potion, High Potion, etc.
    // console.log('potions ran')
    const data = new checked()
    let offset = 0x13f7d8
    offset = data.writeWord(offset, 0x0c04d1fe)	// Assembly patch
    offset = data.writeWord(offset, 0x34040668)
    offset = data.writeWord(offset, 0x8e240018)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x2c8f0005)
    offset = data.writeWord(offset, 0x2c8e0080)
    offset = data.writeWord(offset, 0x15e00003)
    offset = data.writeWord(offset, 0x34040001)
    offset = data.writeWord(offset, 0x0c04385a)
    offset = data.writeWord(offset, 0x34050040)
    offset = data.writeWord(offset, 0x11c00003)
    offset = data.writeWord(offset, 0x8e240018)
    offset = data.writeWord(offset, 0x0c03fc3d)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x08048367)
    offset = data.writeWord(offset, 0x00000000)
    // Assembly adjustmetns
    data.writeChar(0x10d6dc, 0x2c)
    data.writeChar(0x10d6ec, 0x2c)
    data.writeChar(0x10d708, 0x2c)
    data.writeChar(0x10d718, 0x2c)
    data.writeChar(0x10d734, 0x2c)
    data.writeChar(0x10d744, 0x2c)
    data.writeChar(0x10d760, 0x2c)
    data.writeChar(0x10d770, 0x2c)
    data.writeChar(0x10d78c, 0x2c)
    data.writeChar(0x10d79c, 0x2c)
    data.writeChar(0x10d7e4, 0x2c)
    data.writeChar(0x10d7f4, 0x2c)
    // Name Change
    offset = 0xf204c
    offset = data.writeWord(offset, 0x554d4d29)
    offset = data.writeShort(offset, 0x454e)
    offset = 0xf2018
    offset = data.writeWord(offset, 0x554d4d29)
    offset = data.writeShort(offset, 0x454e)
    offset = 0xf1fe8
    offset = data.writeWord(offset, 0x554d4d29)
    offset = data.writeShort(offset, 0x454e)
    offset = 0xf1fb8
    offset = data.writeWord(offset, 0x554d4d29)
    offset = data.writeShort(offset, 0x454e)
    offset = 0xf1f8c
    offset = data.writeWord(offset, 0x554d4d29)
    offset = data.writeShort(offset, 0x454e)
    offset = 0xf1f60
    offset = data.writeWord(offset, 0x554d4d29)
    offset = data.writeShort(offset, 0x454e)
    return data
  }

  function applyLibraryShortcutPatches() {
    const data = new checked()
    let offset = 0x47c22ea
    offset = data.writeWord(offset, 0x02400254)
    offset = data.writeWord(offset, 0x02630221)
    offset = data.writeWord(offset, 0x02320233)
    offset = data.writeWord(offset, 0x02320233)
    offset = data.writeWord(offset, 0x02320233)
    offset = data.writeWord(offset, 0x02320233)
    offset = data.writeWord(offset, 0x02320233)
    data.writeWord(offset, 0x02320233)
    
    offset = 0x47c23c8
    offset = data.writeWord(offset, 0x022f022e)
    offset = data.writeWord(offset, 0x023a022f)
    offset = data.writeWord(offset, 0x023b023a)
    offset = data.writeWord(offset, 0x023b023a)
    offset = data.writeWord(offset, 0x023b023a)
    offset = data.writeWord(offset, 0x023b023a)
    offset = data.writeWord(offset, 0x023b023a)
    offset = data.writeWord(offset, 0x023b023a)
    data.writeShort(offset, 0x023a)
    
    offset = 0x47c24a8
    offset = data.writeWord(offset, 0x00b3026e)
    offset = data.writeWord(offset, 0x014100e7)
    offset = data.writeWord(offset, 0x013f0141)
    offset = data.writeWord(offset, 0x026e00b3)
    offset = data.writeWord(offset, 0x026c026f)
    offset = data.writeWord(offset, 0x026c026d)
    offset = data.writeWord(offset, 0x026c026d)
    offset = data.writeWord(offset, 0x026c026d)
    data.writeShort(offset, 0x026d)
    
    offset = 0x47c26b6
    offset = data.writeWord(offset, 0x026c0251)
    offset = data.writeWord(offset, 0x00e800b4)
    offset = data.writeWord(offset, 0x00ea00e9)
    offset = data.writeWord(offset, 0x00b400eb)
    offset = data.writeWord(offset, 0x0255026c)
    offset = data.writeWord(offset, 0x025d025c)
    offset = data.writeWord(offset, 0x025d025c)
    offset = data.writeWord(offset, 0x025d025c)
    data.writeWord(offset, 0x025d025c)
    
    offset = 0x47c2794
    offset = data.writeWord(offset, 0x0251025a)
    offset = data.writeWord(offset, 0x00b5026e)
    offset = data.writeWord(offset, 0x00ed00ec)
    offset = data.writeWord(offset, 0x00ef00ee)
    offset = data.writeWord(offset, 0x026e00b5)
    offset = data.writeWord(offset, 0x01fd025d)
    offset = data.writeWord(offset, 0x021001f3)
    offset = data.writeWord(offset, 0x01fa01f3)
    offset = data.writeWord(offset, 0x01f40210)
    data.writeShort(offset, 0x0204)
    
    offset = 0x47c2872
    offset = data.writeWord(offset, 0x02500278)
    offset = data.writeWord(offset, 0x026c0259)
    offset = data.writeWord(offset, 0x00f000b6)
    offset = data.writeWord(offset, 0x00f200f1)
    offset = data.writeWord(offset, 0x00b600f3)
    offset = data.writeWord(offset, 0x0255026c)
    offset = data.writeWord(offset, 0x01f901fe)
    offset = data.writeWord(offset, 0x01f3020f)
    offset = data.writeWord(offset, 0x020f01f4)
    data.writeWord(offset, 0x02020272)
    
    offset = 0x47c2950
    offset = data.writeWord(offset, 0x020501f7)
    offset = data.writeWord(offset, 0x02510250)
    offset = data.writeWord(offset, 0x00b7026e)
    offset = data.writeWord(offset, 0x00f500f4)
    offset = data.writeWord(offset, 0x00f700f6)
    offset = data.writeWord(offset, 0x026e00b7)
    offset = data.writeWord(offset, 0x0200025d)
    offset = data.writeWord(offset, 0x02bb01f6)
    offset = data.writeWord(offset, 0x01f801f9)
    offset = data.writeWord(offset, 0x01f30212)
    data.writeShort(offset, 0x0278)
    
    offset = 0x47c2a2e
    offset = data.writeWord(offset, 0x02720273)
    offset = data.writeWord(offset, 0x025a0205)
    offset = data.writeWord(offset, 0x026c0251)
    offset = data.writeWord(offset, 0x00f800b8)
    offset = data.writeWord(offset, 0x00fa00f9)
    offset = data.writeWord(offset, 0x00b800fb)
    offset = data.writeWord(offset, 0x0255026c)
    offset = data.writeWord(offset, 0x020301fe)
    offset = data.writeWord(offset, 0x01fa02bb)
    offset = data.writeWord(offset, 0x02bb01fa)
    data.writeWord(offset, 0x020101f6)
    
    offset = 0x47c2b0c
    offset = data.writeWord(offset, 0x021101f7)
    offset = data.writeWord(offset, 0x02bc01fa)
    offset = data.writeWord(offset, 0x02510252)
    offset = data.writeWord(offset, 0x00b9026e)
    offset = data.writeWord(offset, 0x00fd00fc)
    offset = data.writeWord(offset, 0x00ff00fe)
    offset = data.writeWord(offset, 0x026e00b9)
    offset = data.writeWord(offset, 0x0276025d)
    offset = data.writeWord(offset, 0x02120272)
    offset = data.writeWord(offset, 0x01f301f6)
    offset = data.writeWord(offset, 0x02740273)
    data.writeShort(offset, 0x0203)
    
    offset = 0x47c2bea
    offset = data.writeWord(offset, 0x02540255)
    offset = data.writeWord(offset, 0x02540255)
    offset = data.writeWord(offset, 0x02460255)
    offset = data.writeWord(offset, 0x026c0247)
    offset = data.writeWord(offset, 0x00c300ba)
    offset = data.writeWord(offset, 0x00c500c4)
    offset = data.writeWord(offset, 0x00ba00c6)
    offset = data.writeWord(offset, 0x0255026c)
    offset = data.writeWord(offset, 0x02550254)
    offset = data.writeWord(offset, 0x02550254)
    offset = data.writeWord(offset, 0x02550248)
    data.writeShort(offset, 0x0254)
    
    offset = 0x47c2cc8
    offset = data.writeWord(offset, 0x025d025c)
    offset = data.writeWord(offset, 0x025d025c)
    offset = data.writeWord(offset, 0x025d025c)
    offset = data.writeWord(offset, 0x024f024e)
    offset = data.writeWord(offset, 0x00bb026e)
    offset = data.writeWord(offset, 0x00c800c7)
    offset = data.writeWord(offset, 0x00ca00c9)
    offset = data.writeWord(offset, 0x026e00bb)
    offset = data.writeWord(offset, 0x025c025d)
    offset = data.writeWord(offset, 0x025c025d)
    offset = data.writeWord(offset, 0x025c025d)
    data.writeShort(offset, 0x025d)
    
    offset = 0x47c2da8
    offset = data.writeWord(offset, 0x02210220)
    offset = data.writeWord(offset, 0x02210221)
    offset = data.writeWord(offset, 0x02210221)
    offset = data.writeWord(offset, 0x02210221)
    offset = data.writeWord(offset, 0x02210221)
    offset = data.writeWord(offset, 0x02210221)
    offset = data.writeWord(offset, 0x02210221)
    offset = data.writeWord(offset, 0x021f0221)
    offset = data.writeWord(offset, 0x021f021f)
    offset = data.writeWord(offset, 0x01fd0237)
    offset = data.writeWord(offset, 0x01fa0272)
    data.writeShort(offset, 0x01f9)
    
    offset = 0x47c2e8a
    offset = data.writeWord(offset, 0x02280228)
    offset = data.writeWord(offset, 0x02280228)
    offset = data.writeWord(offset, 0x02280228)
    data.writeShort(offset, 0x0228)
    
    offset = 0x47c2fc8
    offset = data.writeWord(offset, 0x02280228)
    offset = data.writeWord(offset, 0x02280228)
    offset = data.writeWord(offset, 0x02280228)
    offset = data.writeWord(offset, 0x02280228)
    offset = data.writeWord(offset, 0x02280228)
    offset = data.writeWord(offset, 0x0200022a)
    data.writeShort(offset, 0x01f3)

    return data
  }

  function applySingleHitGearPatches() {
    // console.log('Single-Hit Gears')

    const data = new checked()
    let offset

    // First Castle Gear Puzzle - Code by Forat Negre; added by eldri7ch
    offset = 0x055a0f04
    // Set the regisater for door open
    offset = data.writeWord(offset, 0x2403000f)
    // assign the value to RAM
    offset = data.writeWord(offset, 0xa4230fd0)
    // Call sfx player
    offset = data.writeWord(offset, 0x0c06d6f8)
    // set register for which sfx to play
    offset = data.writeWord(offset, 0x34040676)
    // Jump to 0x801a8a70
    offset = data.writeWord(offset, 0x0806a29c)
    data.writeWord(offset, 0x00000000)

    // Second Castle Gear Puzzle - Code by Forat Negre; added by eldri7ch
    offset = 0x059e92d8
    // Set the regisater for door open
    offset = data.writeWord(offset, 0x2403000f)
    // assign the value to RAM
    offset = data.writeWord(offset, 0xa4230f6c)
    // Call sfx player
    offset = data.writeWord(offset, 0x0c04d1fe)
    // set register for which sfx to play
    offset = data.writeWord(offset, 0x34040676)
    // Jump to 0x801a8364
    offset = data.writeWord(offset, 0x0806a0d9)
    data.writeWord(offset, 0x00000000)

    return data
  }
  
  // Randomize reverse castle teleporter by MottZilla
  function applyReverseCastleTeleporterRandoPatches(rng) {
    const reverseTeleporterData = constants.reverseTeleporterData
    const data = new checked()
    let randTp
    let offset
	
    // debug
    // console.log("applyReverseCastleTeleporterRandoPatches executing")
	
    // Select random Tp Location
    randTp = Math.floor(rng() * Math.floor(reverseTeleporterData.length))
	
    // For forcing a selection for testing
    // randTp = 14
    while(randTp == 0)
    {
      randTp = Math.floor(rng() * Math.floor(reverseTeleporterData.length))
    }
    
    // console.log("Selected: " + reverseTeleporterData[randTp].title)
	
    // If Vanilla then we don't write anything.
    if(reverseTeleporterData[randTp].stage == 0x2B)
    {
		  return data
	  }

    // Do writes for updating activation and updating destination
    data.writeShort(0x125C2C, reverseTeleporterData[randTp].stage)	// stage Trigger
    data.writeShort(0x109294, reverseTeleporterData[randTp].stage)	// stage Dest
    data.writeShort(0x125C50, 0x10000 - reverseTeleporterData[randTp].xPos)	// Trigger
    data.writeShort(0x125C84, 0x10000 - reverseTeleporterData[randTp].yPos)	// Trigger
    offset = 0xAE5B6
    offset = data.writeShort(offset, reverseTeleporterData[randTp].xPosWarp)	// Dest
    offset = data.writeShort(offset, reverseTeleporterData[randTp].yPosWarp)	// Dest
    offset = data.writeShort(offset, reverseTeleporterData[randTp].room * 8)	// Dest
    
    data.writeShort(0xFAC7C, reverseTeleporterData[randTp].stage)	// StageId for RTOP teleport load

    // MapCell reveal
    data.writeShort(0x3711a6c, reverseTeleporterData[randTp].mapaddr)
    data.writeShort(0x3711a6e, reverseTeleporterData[randTp].mapmask)
      
    // Adjust RC Teleport in Y-Position
    if( reverseTeleporterData[randTp].yPosSpecial > 0)
    {
      // Special for rooms that are taller than 1 Screen
      data.writeShort(0x1091CC, reverseTeleporterData[randTp].yPosSpecial)
    }
    else
    {
      // Standard for 1 Screen tall rooms uses yPos lower 8-bits.
      data.writeChar(0x1091CC, reverseTeleporterData[randTp].yPos)
    }
	  
    // Optional Tile update to mark the location visually
    if(reverseTeleporterData[randTp].tileofs > 0)
    {
      if(reverseTeleporterData[randTp].tileval > 0xFFFF)
      {
        data.writeWord(reverseTeleporterData[randTp].tileofs, reverseTeleporterData[randTp].tileval)
      }
      else
      {
        data.writeShort(reverseTeleporterData[randTp].tileofs, reverseTeleporterData[randTp].tileval)
      }
	  }
	
    // todo: record the location for the in game map to be used by the rando master function
    // this will let us reveal it for random 2nd castle start.
	
    return data
  }

  function applyZeroDollarRelicPatches() {
    const data = new checked()
    // Patch shop relic cost.
    data.writeWord(0x047a3098, 0x00000000)

    return data
  }

  function applyOpenClockStatuepatches() {
    const data = new checked()
    // Open clock statue.
    data.writeWord(0x04951d4c, 0x3c020002)
    data.writeWord(0x04fcf264, 0x3c020002)

    return data
  }

  function applySpikeRoomRandoPatches(rng) {
    const data = new checked()
    let roomPattern

    // Choose your adventure! (Pick one of the below)
    roomPattern = Math.floor(rng() * Math.floor(100))

    if ([100,99,98,97].includes(roomPattern)) {
      roomPattern = "x"
    } else {
      roomPattern = Math.floor(rng() * Math.floor(4))
    }

    // debug code for testing
    // roomPattern = 3

    // These are simply the writes for each outcome. 
    switch (roomPattern) {
      case 0:
        // console.log("Spike Room Debug: Default Layout Chosen")
        // Nothing because vanilla was also a good arrangement
        break
      case 1:
        // console.log("Spike Room Debug: MM Layout Chosen")
        // The Magic mirror Layout
        offset = 0x44b7c9e
        offset = data.writeWord(offset, 0x071a073b)
        data.writeWord(offset, 0x074d071b)
          
        offset = 0x44b7cfe
        offset = data.writeWord(offset, 0x077d077c)
        data.writeWord(offset, 0x074e0783)
          
        offset = 0x44b7d5e
        offset = data.writeWord(offset, 0x0754073e)
        data.writeWord(offset, 0x07320758)
          
        offset = 0x44b7e66
        offset = data.writeWord(offset, 0x07830781)
        data.writeShort(offset, 0x0782)
          
        offset = 0x44b7ec6
        offset = data.writeWord(offset, 0x0ff00ff0)
        data.writeShort(offset, 0x0ff0)
          
        offset = 0x44b7ede
        offset = data.writeWord(offset, 0x0746073b)
        data.writeShort(offset, 0x0753)
          
        offset = 0x44b7f26
        offset = data.writeWord(offset, 0x0ff00ff0)
        data.writeShort(offset, 0x0ff0)
          
        offset = 0x44b7f3e
        offset = data.writeWord(offset, 0x0746073c)
        data.writeShort(offset, 0x0753)
          
        offset = 0x44b7f86
        offset = data.writeWord(offset, 0x0ff00ff0)
        data.writeWord(offset, 0x0ff00ff0)
          
        offset = 0x44b7f9e
        offset = data.writeWord(offset, 0x07830781)
        data.writeShort(offset, 0x0782)
          
        offset = 0x44b7fde
        offset = data.writeWord(offset, 0x076b076b)
        offset = data.writeWord(offset, 0x076b0779)
        offset = data.writeWord(offset, 0x076b076b)
        offset = data.writeWord(offset, 0x076b0779)
        offset = data.writeWord(offset, 0x076b0779)
        data.writeShort(offset, 0x076b)
          
        offset = 0x44b82fe
        offset = data.writeWord(offset, 0x078f0ff0)
        data.writeWord(offset, 0x0ff0079c)
          
        offset = 0x44b835e
        offset = data.writeWord(offset, 0x07940ff0)
        data.writeWord(offset, 0x0ff007a2)
          
        offset = 0x44b8596
        offset = data.writeWord(offset, 0x07aa0ff0)
        data.writeShort(offset, 0x0ff0)
          
        offset = 0x44b85f6
        offset = data.writeWord(offset, 0x0ff00ff0)
        data.writeShort(offset, 0x0ff0)
          
        offset = 0x44b860e
        offset = data.writeWord(offset, 0x0ff00792)
        data.writeShort(offset, 0x079e)
          
        offset = 0x44b8656
        offset = data.writeWord(offset, 0x0ff00ff0)
        data.writeShort(offset, 0x0ff0)
          
        offset = 0x44b866e
        offset = data.writeWord(offset, 0x0ff0079a)
        data.writeShort(offset, 0x079f)
          
        offset = 0x44b86b6
        offset = data.writeWord(offset, 0x0ff00ff0)
        data.writeWord(offset, 0x0ff00ff0)
          
        offset = 0x44b86d0
        data.writeShort(offset, 0x07aa)
          
        offset = 0x44b870e
        offset = data.writeWord(offset, 0x07960796)
        offset = data.writeWord(offset, 0x079607a9)
        offset = data.writeWord(offset, 0x07960796)
        offset = data.writeWord(offset, 0x07970796)
        offset = data.writeWord(offset, 0x07960796)
        data.writeShort(offset, 0x0796)
          
        offset = 0x44b7d1c
        data.writeWord(offset, 0x075a0ff0)

        break
      case 2: 
        // console.log("Spike Room Debug: New Layout 1 Chosen")
        // The new, evil spike room.
        offset = 0x044b7ac8
        offset = data.writeWord(offset, 0x0750074f)
        data.writeWord(offset, 0x074c074b)

        offset = 0x044b7af2
        offset = data.writeWord(offset, 0x07390728)
        offset = data.writeWord(offset, 0x0752073a)
        data.writeWord(offset, 0x072e074d)

        offset = 0x044b7b0c
        offset = data.writeWord(offset, 0x0738072d)
        data.writeWord(offset, 0x071a0739)

        offset = 0x044b7b16
        offset = data.writeWord(offset, 0x0738074e)
        offset = data.writeWord(offset, 0x07390738)
        offset = data.writeWord(offset, 0x0774073a)
        data.writeWord(offset, 0x072e074d)

        data.writeWord(0x044b7c5c, 0x0750074f)

        offset = 0x044b7c86
        offset = data.writeWord(offset, 0x0771073b)
        data.writeWord(offset, 0x00000751)

        offset = 0x044b7c9e
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7cae
        offset = data.writeWord(offset, 0x07740784)
        data.writeWord(offset, 0x00000751)

        offset = 0x044b7ce6
        offset = data.writeWord(offset, 0x07730770)
        data.writeWord(offset, 0x00000772)

        offset = 0x044b7cfe
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7d0e
        offset = data.writeWord(offset, 0x0774073c)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7d46
        offset = data.writeWord(offset, 0x07710770)
        data.writeWord(offset, 0x00000775)

        offset = 0x044b7d5e
        offset = data.writeWord(offset, 0x073f073e)
        data.writeWord(offset, 0x07320731)

        offset = 0x044b7d6e
        offset = data.writeWord(offset, 0x0774073d)
        data.writeWord(offset, 0x00000772)

        offset = 0x044b7da6
        offset = data.writeWord(offset, 0x0773073c)
        offset = data.writeWord(offset, 0x07780777)
        offset = data.writeWord(offset, 0x076b0740)
        offset = data.writeWord(offset, 0x0731076b)
        offset = data.writeWord(offset, 0x00000732)
        data.writeWord(offset, 0x073e0000)

        data.writeWord(0x044b7dc4, 0x00000735)

        offset = 0x044b7dce
        offset = data.writeWord(offset, 0x07860744)
        data.writeWord(offset, 0x00000755)

        offset = 0x044b7e06
        offset = data.writeWord(offset, 0x07340745)
        offset = data.writeWord(offset, 0x07480747)
        offset = data.writeWord(offset, 0x07480748)
        offset = data.writeWord(offset, 0x074a0748)
        offset = data.writeWord(offset, 0x00000755)
        data.writeWord(offset, 0x07450000)

        data.writeWord(0x044b7e24, 0x00000772)

        data.writeWord(0x044b7e32, 0x00000782)

        offset = 0x044b7e66
        offset = data.writeWord(offset, 0x077d0781)
        offset = data.writeWord(offset, 0x077f077e)
        offset = data.writeWord(offset, 0x0780077f)
        offset = data.writeWord(offset, 0x0783077f)
        offset = data.writeWord(offset, 0x00000782)
        data.writeWord(offset, 0x07810000)

        offset = 0x044b7e80
        offset = data.writeWord(offset, 0x074c074b)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7e8c
        offset = data.writeWord(offset, 0x07830781)
        offset = data.writeWord(offset, 0x00000782)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7ec6
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7ede
        offset = data.writeWord(offset, 0x074f0784)
        data.writeWord(offset, 0x07720750)

        offset = 0x044b7eee
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x07870000)

        offset = 0x044b7f26
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7f3e
        offset = data.writeWord(offset, 0x074b073c)
        data.writeWord(offset, 0x0772074c)

        offset = 0x044b7f4e
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x076b0740)
        offset = data.writeWord(offset, 0x07400779)
        data.writeWord(offset, 0x00330742)

        offset = 0x044b7f86
        offset = data.writeWord(offset, 0x073f073e)
        data.writeWord(offset, 0x07320731)

        offset = 0x044b7f9e
        offset = data.writeWord(offset, 0x074f0770)
        data.writeWord(offset, 0x07530750)

        offset = 0x044b7fae
        offset = data.writeWord(offset, 0x0779073f)
        offset = data.writeWord(offset, 0x075c0742)
        offset = data.writeWord(offset, 0x075d075d)
        offset = data.writeWord(offset, 0x075d075d)
        data.writeWord(offset, 0x074b07b3)

        data.writeWord(0x044b7fdc, 0x076b0740)

        offset = 0x044b7fec
        offset = data.writeWord(offset, 0x07780777)
        data.writeWord(offset, 0x076b0740)

        offset = 0x044b7ffe
        offset = data.writeWord(offset, 0x074b073d)
        data.writeWord(offset, 0x0775074c)

        offset = 0x044b8010
        offset = data.writeWord(offset, 0x077a076c)
        offset = data.writeWord(offset, 0x07620761)
        offset = data.writeWord(offset, 0x07620762)
        data.writeWord(offset, 0x07630762)

        offset = 0x044b805a
        offset = data.writeWord(offset, 0x07430742)
        offset = data.writeWord(offset, 0x074f0744)
        offset = data.writeWord(offset, 0x07770750)
        data.writeWord(offset, 0x07420778)

        offset = 0x044b8070
        offset = data.writeWord(offset, 0x07520752)
        offset = data.writeWord(offset, 0x07680767)
        offset = data.writeWord(offset, 0x07680768)
        data.writeWord(offset, 0x07690768)

        offset = 0x044b8224
        offset = data.writeWord(offset, 0x0790078f)
        offset = data.writeWord(offset, 0x079b0000)
        data.writeWord(offset, 0x078a079c)

        offset = 0x044b823a
        offset = data.writeWord(offset, 0x078a078a)
        data.writeWord(offset, 0x078f078a)

        data.writeWord(0x044b8246, 0x078a079c)

        offset = 0x044b824c
        offset = data.writeWord(offset, 0x07ae078f)
        data.writeWord(offset, 0x079b0000)

        offset = 0x044b8286
        offset = data.writeWord(offset, 0x00000791)
        data.writeWord(offset, 0x0000079d)

        offset = 0x044b829e
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x078f07af)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b82ae
        offset = data.writeWord(offset, 0x00000791)
        data.writeWord(offset, 0x0000079d)

        offset = 0x044b82e6
        offset = data.writeWord(offset, 0x00000792)
        data.writeWord(offset, 0x0000079e)

        data.writeWord(0x044b82fe, 0x00000000)

        data.writeWord(0x044b8304, 0x00000000)

        offset = 0x044b830e
        offset = data.writeWord(offset, 0x00000792)
        data.writeWord(offset, 0x0000079e)

        offset = 0x044b8346
        offset = data.writeWord(offset, 0x000007a4)
        data.writeWord(offset, 0x0000079e)

        offset = 0x044b835e
        offset = data.writeWord(offset, 0x07940000)
        data.writeWord(offset, 0x0000078b)

        offset = 0x044b836e
        offset = data.writeWord(offset, 0x00000793)
        data.writeWord(offset, 0x0000079f)

        offset = 0x044b83a6
        offset = data.writeWord(offset, 0x00000793)
        offset = data.writeWord(offset, 0x079507a7)
        offset = data.writeWord(offset, 0x07970796)
        offset = data.writeWord(offset, 0x07a80795)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b83ce
        offset = data.writeWord(offset, 0x00000799)
        data.writeWord(offset, 0x0000078d)

        offset = 0x044b8406
        offset = data.writeWord(offset, 0x0000079a)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b8412
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x0000079f)

        data.writeWord(0x044b841c, 0x0000079a)

        data.writeWord(0x044b8432, 0x0000079d)

        offset = 0x044b8596
        offset = data.writeWord(offset, 0x07a10000)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x07aa078a)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        data.writeWord(0x044b85b2, 0x079e0000)

        data.writeWord(0x044b85be, 0x079c07af)

        offset = 0x044b85c6
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b85f6
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        data.writeWord(0x044b860e, 0x00000791)

        data.writeWord(0x044b8614, 0x0000079f)

        data.writeWord(0x044b861e, 0x00000000)

        offset = 0x044b8656
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        data.writeWord(0x044b866e, 0x00000792)

        data.writeWord(0x044b8674, 0x0000079e)

        data.writeWord(0x044b867e, 0x00000000)

        offset = 0x044b8684
        offset = data.writeWord(offset, 0x07960798)
        offset = data.writeWord(offset, 0x07960796)
        data.writeWord(offset, 0x07b10796)

        offset = 0x044b86b6
        offset = data.writeWord(offset, 0x07980000)
        data.writeWord(offset, 0x07a80794)

        data.writeWord(0x044b86ce, 0x000007a4)

        data.writeWord(0x044b86d4, 0x0000079f)

        offset = 0x044b86de
        offset = data.writeWord(offset, 0x07960796)
        data.writeWord(offset, 0x000007b1)

        data.writeWord(0x044b872e, 0x00000793)

        data.writeWord(0x044b8734, 0x000007a6)

        offset = 0x044b878c
        offset = data.writeWord(offset, 0x07990798)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x07a807a7)

        break  
      case 3: 
        // console.log("Spike Room Debug: New Layout 2 Chosen")
        // The new, eviler spike room.
        offset = 0x044b7aa4
        offset = data.writeWord(offset, 0x07520752)
        offset = data.writeWord(offset, 0x07520752)
        offset = data.writeWord(offset, 0x072c072b)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        data.writeWord(offset, 0x072c072c)

        offset = 0x044b7b02
        offset = data.writeWord(offset, 0x073a0739)
        offset = data.writeWord(offset, 0x074d0774)
        offset = data.writeWord(offset, 0x0757074e)
        offset = data.writeWord(offset, 0x072f072f)
        offset = data.writeWord(offset, 0x072f072f)
        offset = data.writeWord(offset, 0x072d072f)
        offset = data.writeWord(offset, 0x073a0739)
        offset = data.writeWord(offset, 0x074d074a)
        data.writeWord(offset, 0x0757074e)

        offset = 0x044b7c94
        offset = data.writeWord(offset, 0x0774073b)
        data.writeWord(offset, 0x00000751)

        offset = 0x044b7c9e
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7cac
        offset = data.writeWord(offset, 0x0774073b)
        data.writeWord(offset, 0x00000751)

        offset = 0x044b7cf4
        offset = data.writeWord(offset, 0x0774073c)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7cfe
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7d0c
        offset = data.writeWord(offset, 0x0774073d)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7d54
        offset = data.writeWord(offset, 0x0774073d)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7d5e
        offset = data.writeWord(offset, 0x073e0000)
        data.writeWord(offset, 0x07320731)

        offset = 0x044b7d6a
        offset = data.writeWord(offset, 0x0744073e)
        data.writeWord(offset, 0x07530774)

        offset = 0x044b7db4
        offset = data.writeWord(offset, 0x07740744)
        offset = data.writeWord(offset, 0x00000753)
        offset = data.writeWord(offset, 0x073e0000)
        offset = data.writeWord(offset, 0x077a0744)
        data.writeWord(offset, 0x00000735)

        offset = 0x044b7dca
        offset = data.writeWord(offset, 0x074a0745)
        data.writeWord(offset, 0x07530776)

        data.writeWord(0x044b7e08, 0x0735074a)

        offset = 0x044b7e14
        offset = data.writeWord(offset, 0x0776074a)
        offset = data.writeWord(offset, 0x00000753)
        offset = data.writeWord(offset, 0x0744073e)
        offset = data.writeWord(offset, 0x074a074a)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7e2a
        offset = data.writeWord(offset, 0x073a077c)
        offset = data.writeWord(offset, 0x0755074a)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7e74
        offset = data.writeWord(offset, 0x074a073a)
        offset = data.writeWord(offset, 0x00000755)
        offset = data.writeWord(offset, 0x074a0745)
        offset = data.writeWord(offset, 0x07740776)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7e8c
        offset = data.writeWord(offset, 0x07830781)
        offset = data.writeWord(offset, 0x00000782)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7ed4
        offset = data.writeWord(offset, 0x07830781)
        offset = data.writeWord(offset, 0x00000782)
        offset = data.writeWord(offset, 0x073a077c)
        offset = data.writeWord(offset, 0x0774074a)
        data.writeWord(offset, 0x00000753)

        offset = 0x044b7eee
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x07430000)
        offset = data.writeWord(offset, 0x0779073f)
        data.writeWord(offset, 0x075b0742)

        offset = 0x044b7f3e
        offset = data.writeWord(offset, 0x073a0781)
        data.writeWord(offset, 0x07530774)

        offset = 0x044b7f4e
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x07430000)
        offset = data.writeWord(offset, 0x075c073f)
        offset = data.writeWord(offset, 0x076d076d)
        data.writeWord(offset, 0x0033077a)

        offset = 0x044b7fa0
        offset = data.writeWord(offset, 0x07740784)
        data.writeWord(offset, 0x00000775)

        offset = 0x044b7fae
        offset = data.writeWord(offset, 0x075c073f)
        offset = data.writeWord(offset, 0x076d076d)
        offset = data.writeWord(offset, 0x0761077a)
        offset = data.writeWord(offset, 0x076f076f)
        data.writeWord(offset, 0x074b077b)

        offset = 0x044b8000
        offset = data.writeWord(offset, 0x0786073d)
        data.writeWord(offset, 0x07780777)

        offset = 0x044b8010
        offset = data.writeWord(offset, 0x076f0761)
        offset = data.writeWord(offset, 0x077b076f)
        offset = data.writeWord(offset, 0x07680767)
        data.writeWord(offset, 0x07690768)

        offset = 0x044b805e
        offset = data.writeWord(offset, 0x07440743)
        offset = data.writeWord(offset, 0x074b0752)
        data.writeWord(offset, 0x076b074c)

        offset = 0x044b8070
        offset = data.writeWord(offset, 0x07680767)
        offset = data.writeWord(offset, 0x07690768)
        offset = data.writeWord(offset, 0x074c074b)
        data.writeWord(offset, 0x074c074b)

        offset = 0x044b80c2
        offset = data.writeWord(offset, 0x074f077a)
        data.writeWord(offset, 0x07850750)

        offset = 0x044b80d8
        offset = data.writeWord(offset, 0x0750074f)
        data.writeWord(offset, 0x0750074f)

        offset = 0x044b8232
        offset = data.writeWord(offset, 0x0790078f)
        offset = data.writeWord(offset, 0x079b0000)
        offset = data.writeWord(offset, 0x078a079c)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x0790078f)
        offset = data.writeWord(offset, 0x079b0000)
        data.writeWord(offset, 0x078a079c)

        offset = 0x044b8294
        offset = data.writeWord(offset, 0x00000791)
        data.writeWord(offset, 0x0000079d)

        data.writeWord(0x044b829e, 0x00000000)

        data.writeWord(0x044b82a4, 0x00000000)

        offset = 0x044b82ac
        offset = data.writeWord(offset, 0x00000791)
        data.writeWord(offset, 0x0000079d)

        offset = 0x044b82f4
        offset = data.writeWord(offset, 0x000007a4)
        data.writeWord(offset, 0x0000079f)

        data.writeWord(0x044b82fe, 0x00000000)

        data.writeWord(0x044b8304, 0x00000000)

        offset = 0x044b830c
        offset = data.writeWord(offset, 0x00000792)
        data.writeWord(offset, 0x0000079e)

        offset = 0x044b8354
        offset = data.writeWord(offset, 0x00000793)
        data.writeWord(offset, 0x0000079e)

        offset = 0x044b835e
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x0000078b)

        offset = 0x044b836c
        offset = data.writeWord(offset, 0x00000799)
        data.writeWord(offset, 0x0000079e)

        offset = 0x044b83b4
        offset = data.writeWord(offset, 0x00000799)
        offset = data.writeWord(offset, 0x0000079f)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000799)
        data.writeWord(offset, 0x0000078d)

        offset = 0x044b83ca
        offset = data.writeWord(offset, 0x0000079a)
        data.writeWord(offset, 0x079f0000)

        data.writeWord(0x044b8418, 0x0000079e)

        data.writeWord(0x044b841e, 0x00000799)

        offset = 0x044b842c
        offset = data.writeWord(offset, 0x00000790)
        offset = data.writeWord(offset, 0x0000079d)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b85a4
        offset = data.writeWord(offset, 0x00000790)
        offset = data.writeWord(offset, 0x0000079d)
        data.writeWord(offset, 0x0000079a)

        data.writeWord(0x044b85b2, 0x079e0000)

        data.writeWord(0x044b85be, 0x000007af)

        offset = 0x044b85c6
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        data.writeWord(0x044b8606, 0x000007af)

        data.writeWord(0x044b860e, 0x00000790)

        data.writeWord(0x044b8614, 0x0000079f)

        data.writeWord(0x044b861e, 0x00000000)

        offset = 0x044b8628
        offset = data.writeWord(offset, 0x07950798)
        data.writeWord(offset, 0x07970796)

        offset = 0x044b8670
        offset = data.writeWord(offset, 0x00000790)
        data.writeWord(offset, 0x0000079e)

        offset = 0x044b867e
        offset = data.writeWord(offset, 0x07950000)
        offset = data.writeWord(offset, 0x07980797)
        data.writeWord(offset, 0x000007b0)

        offset = 0x044b86d0
        offset = data.writeWord(offset, 0x00000792)
        data.writeWord(offset, 0x000007a6)

        data.writeWord(0x044b86de, 0x000007b0)

        offset = 0x044b8730
        offset = data.writeWord(offset, 0x00000793)
        data.writeWord(offset, 0x07a807a7)

        offset = 0x044b878e
        offset = data.writeWord(offset, 0x07990798)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x07b10000)

        break
      case "x":
        // console.log("Spike Room Debug: Mercy Layout Chosen")
        // The "simply walk through" option
        offset = 0x044b7aa0
        offset = data.writeWord(offset, 0x07220721)
        offset = data.writeWord(offset, 0x07220722)
        offset = data.writeWord(offset, 0x07220722)
        offset = data.writeWord(offset, 0x07220722)
        offset = data.writeWord(offset, 0x071e0722)
        offset = data.writeWord(offset, 0x071f071f)
        offset = data.writeWord(offset, 0x071f071f)
        offset = data.writeWord(offset, 0x071f071f)
        offset = data.writeWord(offset, 0x071d071f)
        offset = data.writeWord(offset, 0x07b907b8)
        offset = data.writeWord(offset, 0x07bb07ba)
        offset = data.writeWord(offset, 0x07bd07bc)
        data.writeWord(offset, 0x071a07b5)

        offset = 0x044b7af4
        offset = data.writeWord(offset, 0x073a0739)
        offset = data.writeWord(offset, 0x074d074a)
        offset = data.writeWord(offset, 0x073a0783)
        offset = data.writeWord(offset, 0x072c072b)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x0721072c)
        offset = data.writeWord(offset, 0x07220722)
        offset = data.writeWord(offset, 0x07220722)
        offset = data.writeWord(offset, 0x07220722)
        offset = data.writeWord(offset, 0x07230722)
        data.writeWord(offset, 0x071f071e)

        offset = 0x044b7c58
        offset = data.writeWord(offset, 0x071f071f)
        offset = data.writeWord(offset, 0x071f071f)
        data.writeWord(offset, 0x071f071f)

        offset = 0x044b7c86
        offset = data.writeWord(offset, 0x07830781)
        offset = data.writeWord(offset, 0x00000782)
        offset = data.writeWord(offset, 0x077d077c)
        offset = data.writeWord(offset, 0x072f072f)
        offset = data.writeWord(offset, 0x072f072f)
        offset = data.writeWord(offset, 0x072f072e)
        offset = data.writeWord(offset, 0x0728072f)
        offset = data.writeWord(offset, 0x072c072b)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x07210736)
        offset = data.writeWord(offset, 0x07220722)
        offset = data.writeWord(offset, 0x07220722)
        data.writeWord(offset, 0x07220722)

        offset = 0x044b7cfe
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x077d077c)
        offset = data.writeWord(offset, 0x072f072f)
        offset = data.writeWord(offset, 0x072e072f)
        offset = data.writeWord(offset, 0x072e072f)
        offset = data.writeWord(offset, 0x072b0728)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        offset = data.writeWord(offset, 0x072c072c)
        data.writeWord(offset, 0x0736072c)

        offset = 0x044b7d5e
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7d74
        offset = data.writeWord(offset, 0x077d077c)
        offset = data.writeWord(offset, 0x072e072f)
        data.writeWord(offset, 0x0728072f)

        offset = 0x044b7db2
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7dcc
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7e0c
        offset = data.writeWord(offset, 0x076d076c)
        offset = data.writeWord(offset, 0x076d076d)
        offset = data.writeWord(offset, 0x076d076d)
        offset = data.writeWord(offset, 0x076d076d)
        offset = data.writeWord(offset, 0x0000077a)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7e2c
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x00000000)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b7e6a
        offset = data.writeWord(offset, 0x076e0752)
        offset = data.writeWord(offset, 0x076f076f)
        offset = data.writeWord(offset, 0x076f076f)
        offset = data.writeWord(offset, 0x076f076f)
        offset = data.writeWord(offset, 0x077b076f)
        offset = data.writeWord(offset, 0x076d076c)
        offset = data.writeWord(offset, 0x076d076d)
        offset = data.writeWord(offset, 0x076d076d)
        offset = data.writeWord(offset, 0x076d076d)
        offset = data.writeWord(offset, 0x0000077a)
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x075b075b)
        offset = data.writeWord(offset, 0x075b075b)
        data.writeWord(offset, 0x0000075b)

        offset = 0x044b7eca
        offset = data.writeWord(offset, 0x07670752)
        offset = data.writeWord(offset, 0x07680768)
        offset = data.writeWord(offset, 0x07680768)
        offset = data.writeWord(offset, 0x07680768)
        offset = data.writeWord(offset, 0x07690768)
        offset = data.writeWord(offset, 0x076f076e)
        offset = data.writeWord(offset, 0x076f076f)
        offset = data.writeWord(offset, 0x076f076f)
        offset = data.writeWord(offset, 0x076f076f)
        offset = data.writeWord(offset, 0x076c077b)
        offset = data.writeWord(offset, 0x076d076d)
        data.writeWord(offset, 0x076d076d)

        offset = 0x044b7f2a
        offset = data.writeWord(offset, 0x074c074b)
        offset = data.writeWord(offset, 0x074c074b)
        offset = data.writeWord(offset, 0x07520752)
        offset = data.writeWord(offset, 0x074c074b)
        offset = data.writeWord(offset, 0x074c074b)
        offset = data.writeWord(offset, 0x07680767)
        offset = data.writeWord(offset, 0x07680768)
        offset = data.writeWord(offset, 0x07680768)
        offset = data.writeWord(offset, 0x07680768)
        offset = data.writeWord(offset, 0x076e0769)
        offset = data.writeWord(offset, 0x076f076f)
        data.writeWord(offset, 0x076f076f)

        offset = 0x044b7f8a
        offset = data.writeWord(offset, 0x0750074f)
        offset = data.writeWord(offset, 0x0750074f)
        offset = data.writeWord(offset, 0x074c074b)
        offset = data.writeWord(offset, 0x0750074f)
        offset = data.writeWord(offset, 0x0750074f)
        offset = data.writeWord(offset, 0x074b0752)
        offset = data.writeWord(offset, 0x07be074c)
        offset = data.writeWord(offset, 0x074b07b6)
        offset = data.writeWord(offset, 0x074b074c)
        offset = data.writeWord(offset, 0x0767074c)
        offset = data.writeWord(offset, 0x07680768)
        data.writeWord(offset, 0x07680768)

        offset = 0x044b7fee
        offset = data.writeWord(offset, 0x074c074b)
        offset = data.writeWord(offset, 0x0750074f)
        offset = data.writeWord(offset, 0x07b407b6)
        offset = data.writeWord(offset, 0x07b507bd)
        offset = data.writeWord(offset, 0x074f07be)
        offset = data.writeWord(offset, 0x074b0750)
        offset = data.writeWord(offset, 0x074f074c)
        offset = data.writeWord(offset, 0x074f0750)
        offset = data.writeWord(offset, 0x07520750)
        data.writeWord(offset, 0x07b80752)

        offset = 0x044b804e
        offset = data.writeWord(offset, 0x0750074f)
        offset = data.writeWord(offset, 0x074c074b)
        offset = data.writeWord(offset, 0x07b907bf)
        offset = data.writeWord(offset, 0x07bb07ba)
        offset = data.writeWord(offset, 0x074b07b6)
        offset = data.writeWord(offset, 0x074f074c)
        offset = data.writeWord(offset, 0x074b0750)
        data.writeWord(offset, 0x074b074c)

        data.writeWord(0x044b8078, 0x07bd07bc)

        offset = 0x044b80ae
        offset = data.writeWord(offset, 0x07b907bf)
        offset = data.writeWord(offset, 0x07bb07ba)
        offset = data.writeWord(offset, 0x07b907bf)
        offset = data.writeWord(offset, 0x07bb07ba)
        offset = data.writeWord(offset, 0x074f0752)
        offset = data.writeWord(offset, 0x07bf0750)
        offset = data.writeWord(offset, 0x074f07c0)
        data.writeWord(offset, 0x074f0750)

        offset = 0x044b8226
        offset = data.writeWord(offset, 0x078a0790)
        offset = data.writeWord(offset, 0x07af079b)
        data.writeWord(offset, 0x078a0790)

        data.writeWord(0x044b823e, 0x00000000)

        data.writeWord(0x044b8288, 0x000007af)

        offset = 0x044b8290
        offset = data.writeWord(offset, 0x078a07aa)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a07a0)
        data.writeWord(offset, 0x0000078a)

        offset = 0x044b82fe
        offset = data.writeWord(offset, 0x00000000)
        offset = data.writeWord(offset, 0x07aa078f)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a078a)
        offset = data.writeWord(offset, 0x078a07a0)
        data.writeWord(offset, 0x0000078a)

        data.writeWord(0x044b835e, 0x00000000)

        data.writeWord(0x044b8364, 0x00000000)

        offset = 0x044b8374
        offset = data.writeWord(offset, 0x07aa078f)
        offset = data.writeWord(offset, 0x078a078a)
        data.writeWord(offset, 0x078f078a)

        offset = 0x044b83ac
        offset = data.writeWord(offset, 0x07960795)
        offset = data.writeWord(offset, 0x07970797)
        data.writeWord(offset, 0x07950797)

        data.writeWord(0x044b83bc, 0x00000797)

        data.writeWord(0x044b83c4, 0x00000000)

        data.writeWord(0x044b83ce, 0x00000000)

        offset = 0x044b841e
        offset = data.writeWord(offset, 0x079607a3)
        offset = data.writeWord(offset, 0x07970797)
        offset = data.writeWord(offset, 0x07950797)
        offset = data.writeWord(offset, 0x07970796)
        offset = data.writeWord(offset, 0x00000797)
        data.writeWord(offset, 0x00000000)

        offset = 0x044b85c0
        offset = data.writeWord(offset, 0x079507a3)
        data.writeWord(offset, 0x07960796)

        break
    }
    
    return data
  }
  
  function applyLycanModePatches() {
    const data = new checked()
    // Enable all wolf relics to be used without the relics.
    // Soul of Wolf
    data.writeWord(0x00118b78, 0x0803fbfc)
    // Power of Wolf (R then L)
    data.writeWord(0x0014e0d4, 0x0804b5bb)
    data.writeWord(0x0014e12c, 0x0804b5d1)
    // Skill of Wolf charge
    data.writeWord(0x0014d53c, 0x00000000)
    // Skill of Wolf under water check
    data.writeWord(0x0014d2c0, 0x00000000)
    // Skill of Wolf swim
    data.writeWord(0x0014fb30, 0x00000000)

    // Lower MP cost for Wolf
    // Stay in Wolf form for free.
    data.writeShort(0x00118cc8, 0x0000)
    // Reduce MP consumption for hitting enemies mid-run.
    data.writeChar(0x000b53b0, 0x01)

    return data
  }

  function applyWarlockModePatches() {
    const data = new checked()

    // Enable Mist at the start without relics.
    data.writeWord(0x00118ac0,0x00000000)

    // Mist Cost = 0
    data.writeShort(0x00118b34,0x0000)
    data.writeShort(0x00118ae8,0x0000)

    // INT = 99, the rest = 1
    data.writeWord(0x00119b70,0x34020001)   
    data.writeWord(0x00119b78,0x34020001)
    data.writeWord(0x00119b80,0x34020063)   
    data.writeWord(0x00119b88,0x34020001)

    // Summon Spirit cost 1 mana
    data.writeChar(0x000b5260,0x01)
    // Dark Metamorphosis cost 2 mana
    data.writeChar(0x000b5244,0x02)
    // Hellfire/Dark Inferno cost 2 mana
    data.writeChar(0x000b527c,0x02)
    // Tetra spirit cost 3 mana
    data.writeChar(0x000b5298,0x03)
    // Soul Steal cost 4 mana
    data.writeChar(0x000b52d0,0x04)

    return data
  }

  function applyNimbleLiteModePatches() {
    const data = new checked()

    // Enable Leap Stone at the start without relics.
    data.writeWord(0x0012c7b8,0x00000000)

    // Enable Gravity Boots at the start without relics.
    data.writeWord(0x0012cb08,0x00000000)

    // Enable Soul of Bat at the start without relics.
    data.writeWord(0x00118a58,0x00000000)

    // Wing Smash Cost = 0
    data.writeChar(0x000b52ec,0x00)

    // Gravity Jump Cost = 0
    data.writeShort(0x00118d3c,0x0000)

    // Soul of Bat Cost = 0
    data.writeShort(0x00118a70,0x0000)

    return data
  }

  function applyLevelOneModePatches() {
    // Increase experience to reach level 2 to 999,999
    const data = new checked()
    const expValue = 0x000f423f
    let offset

    offset = 0x000b9f30
    data.writeWord(offset,expValue)

    offset = 0x0436812c
    data.writeWord(offset,expValue)

    return data
  }

  function applyInstantDeathModePatches() {
    // Forces every attack to be registered as fatal.
    const data = new checked()

    data.writeWord(0x0011892c,0x34030000)

    return data
  }

  function applyCornucopiaModePatches() {
    // makes every enemy drop any item in the game*
    // *Not Alucart mail or Secret boots
    const data = new checked()
    let startArray = [
      0x044041B8,
      0x044D51C8,
      0x04570B40,
      0x0460C538,
      0x046C796C,
      0x047EB654,
      0x049486AC,
      0x04A1E2D4,
      0x04AE2618,
      0x04BB2E60,
      0x04C87364,
      0x04D37024,
      0x04DC48E8,
      0x04E6EBD0,
      0x04F0B404,
      0x04FC5488,
      0x05080920,
      0x05137C44,
      0x051E9624,
      0x052C0EA8,
      0x054373C0,
      0x054F3D58,
      0x055A69E4,
      0x05643E94,
      0x056E3EF0,
      0x0577E534,
      0x058083E8,
      0x058083E8,
      0x05936CC8,
      0x059EFEF4,
      0x05A7B11C,
      0x05B0DF44,
      0x05FF01C0,
      0x06099CD4,
      0x0612B344,
      0x061D37C8,
      0x06286D00,
      0x06332A08,
      0x063DB6C8,
      0x0648F8B8,
      0x06518B94,
      0x065AA1D8,
      0x06648AD4,
      0x066CE34C,
      0x067595FC,
      0x067EDE00,
      0x068A0104,
      0x069577A0,
      0x069EBD48,
      0x06A7E1AC
    ]
    let offset
    i = startArray.length

    while (i > 0) {
      offset = startArray.pop()

      // debug only
      // console.log(offset)
      
      try {
        offset = data.writeWord(offset,0x0c005839) // call 800160e4
        offset = data.writeWord(offset,0x00000000) // nop
        offset = data.writeWord(offset,0x304200ff) // and r2,0ffh
        offset = data.writeWord(offset,0x24420001) // add r2,1
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff57) // sub r3,0a9h
        offset = data.writeWord(offset,0x1060fff9) // jz -7
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff49) // sub r3,0b7h
        offset = data.writeWord(offset,0x14600002) // jnz +2
        offset = data.writeWord(offset,0x00000000) // nop
        offset = data.writeWord(offset,0x34020102) // mov r2,102h
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff3d) // sub r3,0c3h
        offset = data.writeWord(offset,0x1060fff1) // jz -15
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff35) // sub r3,0cbh
        offset = data.writeWord(offset,0x1060ffee) // jz -18
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff27) // sub r3,0d9h
        offset = data.writeWord(offset,0x1060ffeb) // jz -21
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff1e) // sub r3,0e2h
        offset = data.writeWord(offset,0x1060ffe8) // jz -24
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff0f) // sub r3,0f1h
        offset = data.writeWord(offset,0x10600004) // jz +4
        offset = data.writeWord(offset,0x34430000) // mov r3,r2
        offset = data.writeWord(offset,0x2463ff0e) // sub r3,0f2h
        offset = data.writeWord(offset,0x14600002) // jnz +2
        offset = data.writeWord(offset,0x00000000) // nop
        offset = data.writeWord(offset,0x34020101) // mov r2,101h
        offset = data.writeWord(offset,0x34520000) // mov r18,r2
        offset = data.writeWord(offset,0x18000008) // jrel 8
        data.writeWord(offset,0x00000000)          // nop
      } catch (err) {
        console.error(err)
      }

      i--
    }

    return data
  }

  function applyRainbowMantlePatches() {
    const data = new checked()
    let offset

    // Set description and item name
    // Rainbow Robe - Fabric color changes with time
    offset = 0x000f42ec
    offset = data.writeWord(offset, 0x72626146)
    offset = data.writeWord(offset, 0x63206369)
    offset = data.writeWord(offset, 0x726f6c6f)
    offset = data.writeWord(offset, 0x61686320)
    offset = data.writeWord(offset, 0x7365676e)
    offset = data.writeWord(offset, 0x74697720)
    offset = data.writeWord(offset, 0x69742068)
    offset = data.writeWord(offset, 0x0000656d)
    offset = data.writeWord(offset, 0x4e494132)
    offset = data.writeWord(offset, 0x00574f42)
    offset = data.writeWord(offset, 0x45424f52)
    offset = data.writeWord(offset, 0x000000ff)

    offset = 0x0438ca84
    offset = data.writeWord(offset, 0x72626146)
    offset = data.writeWord(offset, 0x63206369)
    offset = data.writeWord(offset, 0x726f6c6f)
    offset = data.writeWord(offset, 0x61686320)
    offset = data.writeWord(offset, 0x7365676e)
    offset = data.writeWord(offset, 0x74697720)
    offset = data.writeWord(offset, 0x69742068)
    offset = data.writeWord(offset, 0x0000656d)
    offset = data.writeWord(offset, 0x4e494132)
    offset = data.writeWord(offset, 0x00574f42)
    offset = data.writeWord(offset, 0x45424f52)
    offset = data.writeWord(offset, 0x000000ff)

    // change it to use the CON value from Saturn
    data.writeChar(0x000B4A7D,0x07)

    // replace the sprite
    offset = 0xDE3CC
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x11000000)
    offset = data.writeWord(offset,0x011111)
    offset = data.writeWord(offset,0x32100000)
    offset = data.writeWord(offset,0x0625144)
    offset = data.writeWord(offset,0x77260000)
    offset = data.writeWord(offset,0x062887)
    offset = data.writeWord(offset,0x72600000)
    offset = data.writeWord(offset,0x062977)
    offset = data.writeWord(offset,0x26000000)
    offset = data.writeWord(offset,0x06585)
    offset = data.writeWord(offset,0x62600000)
    offset = data.writeWord(offset,0x069266)
    offset = data.writeWord(offset,0x69600000)
    offset = data.writeWord(offset,0x0642977)
    offset = data.writeWord(offset,0x75a60000)
    offset = data.writeWord(offset,0x0639577)
    offset = data.writeWord(offset,0x7b526000)
    offset = data.writeWord(offset,0x06a2acc)
    offset = data.writeWord(offset,0xc7bd2600)
    offset = data.writeWord(offset,0x062a8cc)
    offset = data.writeWord(offset,0xcc7bd600)
    offset = data.writeWord(offset,0x06d28cc)
    offset = data.writeWord(offset,0xcc75b600)
    offset = data.writeWord(offset,0x062d5cc)
    offset = data.writeWord(offset,0x7b8b6000)
    offset = data.writeWord(offset,0x06b2b57)
    offset = data.writeWord(offset,0x66660000)
    offset = data.writeWord(offset,0x066666)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
      
      //replace the palette data for the sprite
    offset = 0xEE8FC
    offset = data.writeWord(offset,0x14470000)
    offset = data.writeWord(offset,0x512f5194)
    offset = data.writeWord(offset,0x56153ccc)
    offset = data.writeWord(offset,0x24a21c44)
    offset = data.writeWord(offset,0x26fe72fc)
    offset = data.writeWord(offset,0x3da40ace)
    offset = data.writeWord(offset,0x4ea03506)
    offset = data.writeWord(offset,0x00)
    return data
  }

  // =========================================================================
  //  #region Preset: Argument 
  // =========================================================================

  // Research and function by MottZilla & eldri7ch.
  function applyNewGoals(nGoal) {
    const data = new checked()
    // define address to hook
    const jmpAddr = 0x04fcf814
    // define address for functions (inside Black Marble Gallery Overlay)
    const funcAddress = 0x04fe4f68
    let offset
    // Debug goal
    // console.log('new goal: ' + nGoal)
    // Patch new goals
    switch (nGoal) {
    case 'b':
      // All Bosses
      offset = jmpAddr
      data.writeWord(offset, 0x08074fbc)

      offset = funcAddress
      offset = data.writeWord(offset, 0x3c108003)
      offset = data.writeWord(offset, 0x3610ca2c)
      offset = data.writeWord(offset, 0x3c118003)
      offset = data.writeWord(offset, 0x3631ca80)
      offset = data.writeWord(offset, 0x8e120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x12400005)
      offset = data.writeWord(offset, 0x26100004)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080704e4)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080705e4)
      offset = data.writeWord(offset, 0x00000000)

      // Remove need for Vlads
      offset = 0x04fcf7f3
      data.writeChar(offset, 0x34)
      break
    case 'r':
      // All Relics
      offset = jmpAddr
      data.writeWord(offset, 0x08074fbc)

      offset = funcAddress
      offset = data.writeWord(offset, 0x3c108009)
      offset = data.writeWord(offset, 0x36107964)
      offset = data.writeWord(offset, 0x3c118009)
      offset = data.writeWord(offset, 0x3631797b)
      offset = data.writeWord(offset, 0x92120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x1240000f)
      offset = data.writeWord(offset, 0x26100001)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x3c108009)
      offset = data.writeWord(offset, 0x3610797d)
      offset = data.writeWord(offset, 0x3c118009)
      offset = data.writeWord(offset, 0x36317982)
      offset = data.writeWord(offset, 0x92120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x12400005)
      offset = data.writeWord(offset, 0x26100001)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080704e4)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080705e4)
      offset = data.writeWord(offset, 0x00000000)
      break
    case 'a':
    case 'y':
      // All Bosses & Relics (ABRSR)
      offset = jmpAddr
      data.writeWord(offset, 0x08074fbc)

      offset = funcAddress
      offset = data.writeWord(offset, 0x3c108003)
      offset = data.writeWord(offset, 0x3610ca2c)
      offset = data.writeWord(offset, 0x3c118003)
      offset = data.writeWord(offset, 0x3631ca80)
      offset = data.writeWord(offset, 0x8e120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x12400019)
      offset = data.writeWord(offset, 0x26100004)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x3c108009)
      offset = data.writeWord(offset, 0x36107964)
      offset = data.writeWord(offset, 0x3c118009)
      offset = data.writeWord(offset, 0x3631797b)
      offset = data.writeWord(offset, 0x92120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x1240000f)
      offset = data.writeWord(offset, 0x26100001)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x3c108009)
      offset = data.writeWord(offset, 0x3610797d)
      offset = data.writeWord(offset, 0x3c118009)
      offset = data.writeWord(offset, 0x36317982)
      offset = data.writeWord(offset, 0x92120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x12400005)
      offset = data.writeWord(offset, 0x26100001)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080704e4)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080705e4)
      offset = data.writeWord(offset, 0x00000000)
      break
    case 'v':
    case 'x':
      // All Bosses All Vlads
      offset = jmpAddr
      data.writeWord(offset, 0x08074fbc)

      offset = funcAddress
      offset = data.writeWord(offset, 0x3c108003)
      offset = data.writeWord(offset, 0x3610ca2c)
      offset = data.writeWord(offset, 0x3c118003)
      offset = data.writeWord(offset, 0x3631ca80)
      offset = data.writeWord(offset, 0x8e120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x1240000f)
      offset = data.writeWord(offset, 0x26100004)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x3c108009)
      offset = data.writeWord(offset, 0x3610797d)
      offset = data.writeWord(offset, 0x3c118009)
      offset = data.writeWord(offset, 0x36317982)
      offset = data.writeWord(offset, 0x92120000)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x12400005)
      offset = data.writeWord(offset, 0x26100001)
      offset = data.writeWord(offset, 0x1611fffb)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080704e4)
      offset = data.writeWord(offset, 0x00000000)
      offset = data.writeWord(offset, 0x080705e4)
      offset = data.writeWord(offset, 0x00000000)
      break
    }

    // insert code to help the tracker here.
    return data
  }

  function applyBountyHunterTargets(rng, bhmode) {
    // Written By: MottZilla
    // Selects 5 Enemies as Bounty Hunter Targets, sets their drops and
    // applies hints to the Cards.
    const bountyHunterTargets = enemies.bountyHunterTargets
    const data = new checked()
    
    // console.log('Apply BH components')
    let TargetHeartId
    let TargetToothId
    let TargetRibId
    let TargetRingId
    let TargetEyeId
    let TargetHeartEnemyId
    let TargetToothEnemyId
    let TargetRibEnemyId
    let TargetRingEnemyId
    let TargetEyeEnemyId	
    let VladDropRate = 16
    let offset
    let EBase = 0xb5858
    let dindex = 6

    const BHMODE = constants.BHMODE
    
    // Support Functions
    function getEnemyOffset(id) {
      let offsetE, offsetS
      offsetE = id * 0x28
      offsetS = Math.floor((offsetE + 0x100) / 0x800) * 0x130
      return EBase + offsetE + offsetS
    }

    function writeTargetText(TargetOfs) {
      TargetOfs = data.writeWord(TargetOfs, 0x47524154)  // TARG
      TargetOfs = data.writeShort(TargetOfs, 0x5445)     // ET
      TargetOfs = data.writeChar(TargetOfs, 0x20)        // ' '
      return TargetOfs
    }
    
    function writeEnemyText(TargetId) {
      for(let i = 0; i < bountyHunterTargets[TargetId].name.length; i++) {
        offset = data.writeChar(
          offset,
          bountyHunterTargets[TargetId].name.charCodeAt(i),
        )
      }
      data.writeChar(offset, 0) // String Termination
    }
    
    function writeTargetData(Id, EnemyId, HintOffset, VladNumber) {
      offset = getEnemyOffset(EnemyId)
      data.writeShort(offset + 0x1a, 0xb5 + VladNumber)
      data.writeShort(offset + 0x1e, VladDropRate)
      if(bhmode === BHMODE.TARGET_CONFIRMED) {
        data.writeChar(offset + 0x25, 0)
      }
      if(HintOffset > 0) {
        // Writing Hint String
        offset = writeTargetText(HintOffset)
        // Write Enemy Name on Card
        writeEnemyText(Id) 
      }
    }
    
    function changeCardNames() {
      // Set Relic Name (Heart Card)
      offset = 0xf5581
      offset = data.writeWord(offset, 0x72616548)
      offset = data.writeChar(offset, 0x74)
      // Set Relic Name (Tooth Card)
      offset = 0xf55ac
      offset = data.writeWord(offset, 0x746f6f54)
      offset = data.writeChar(offset, 0x68)
      // Set Relic Name (Rib Card)
      offset = 0xf55d9
      offset = data.writeWord(offset, 0x20626952)
      offset = data.writeWord(offset, 0x64726143)
      offset = data.writeChar(offset, 0)
      // Set Relic Name (Ring Card)
      offset = 0xf5608
      offset = data.writeWord(offset, 0x676e6952)
      offset = data.writeWord(offset, 0x72614320)
      offset = data.writeShort(offset, 0x0064)
      // Set Relic Name (Eye Card)
      offset = 0xf5635
      offset = data.writeWord(offset, 0x20657945)
      offset = data.writeWord(offset, 0x64726143)
      offset = data.writeChar(offset, 0)
    }
    
    function enemyHasVlad(enemyId) {
      let VladReturn = 0
      // Handle Duplicates
      // Axe Knight
      if (enemyId == 246) {
        enemyId = 6
      }
      // Flying Zombie
      if (enemyId == 15) {
        enemyId = 14
      }
      // Merman
      if (enemyId == 29) {
        enemyId = 27
      }
      // Spectral sword
      if (enemyId == 136 || enemyId == 138) {
        enemyId = 129
      }
      // CORPSEWEED
      if (enemyId == 159) {
        enemyId = 158
      }
      // VENUS WEED
      if (enemyId == 162) {
        enemyId = 161
      }
      // Medusa head
      if (enemyId == 304) {
        enemyId = 303
      }
      // Blue Venus WEED
      if (enemyId == 393) {
        enemyId = 392
      }
      // Bone ARK
      if (enemyId == 46) {
        enemyId = 45
      }
      // OROBOUROUS
      if (enemyId == 142 || enemyId == 143) {
        enemyId = 141
      }

      if (TargetHeartEnemyId == enemyId) {
        VladReturn = 1
      }
      if (TargetToothEnemyId == enemyId) {
        VladReturn = 2
      }
      if (TargetRibEnemyId == enemyId) {
        VladReturn = 3
      }
      if (TargetRingEnemyId == enemyId) {
        VladReturn = 4
      }
      if (TargetEyeEnemyId == enemyId) {
        VladReturn = 5
      }
      return VladReturn
    }
    
    function selectTargets() {
      TargetHeartId =
        TargetToothId =
        TargetRibId =
        TargetRingId =
        TargetEyeId = 0
      while (TargetHeartId == 0) {
        TargetHeartId = Math.floor(
          rng() * Math.floor(bountyHunterTargets.length)
        )
      }
      // Heart of Vlad - Pick Enemy Id
      TargetHeartEnemyId = bountyHunterTargets[TargetHeartId].enemyid
      while (TargetToothId == TargetHeartId || TargetToothId == 0) {
        // Tooth of Vlad - Pick Enemy Id (Can't match Heart)
        TargetToothId = Math.floor(
          rng() * Math.floor(bountyHunterTargets.length))
      }
      TargetToothEnemyId = bountyHunterTargets[TargetToothId].enemyid
      while (TargetRibId == TargetHeartId
             || TargetRibId == TargetToothId
             || TargetRibId == 0) {
        // Rib of Vlad - Pick Enemy Id (Can't Match Heart, Tooth)
        TargetRibId = Math.floor(
          rng() * Math.floor(bountyHunterTargets.length)
        )
      }
      TargetRibEnemyId = bountyHunterTargets[TargetRibId].enemyid		
      while (TargetRingId == TargetHeartId
             || TargetRingId == TargetToothId
             || TargetRingId == TargetRibId || TargetRingId == 0) {
        // Ring of Vlad - Pick Enemy Id (Can't Match Heart, Tooth, Rib)
        TargetRingId = Math.floor(
          rng() * Math.floor(bountyHunterTargets.length)
        )
      }
      TargetRingEnemyId = bountyHunterTargets[TargetRingId].enemyid
      // Eye of Vlad - Pick Enemy Id (Can't Match Heart, Tooth, Rib, Ring)
      while (TargetEyeId == TargetHeartId
             || TargetEyeId == TargetToothId
             || TargetEyeId == TargetRibId
             || TargetEyeId == TargetRingId
             || TargetEyeId == 0) {
        TargetEyeId = Math.floor(
          rng() * Math.floor(bountyHunterTargets.length)
        )
      }
      TargetEyeEnemyId = bountyHunterTargets[TargetEyeId].enemyid		
    }

    function handleDuplicateDefs() {
      // AXE KNIGHT
      if (enemyHasVlad(6) > 0) {
        writeTargetData(0, 246, 0, enemyHasVlad(6))
      }
      // FLYING ZOMBIE
      if (enemyHasVlad(14) > 0) {
        writeTargetData(0, 15, 0, enemyHasVlad(14))
      }
      // MERMAN
      if (enemyHasVlad(27) > 0) {
        writeTargetData(0, 29, 0, enemyHasVlad(27))
      }
      // SPECTRAL SWORD
      if (enemyHasVlad(129) > 0) {
        writeTargetData(0, 136, 0, enemyHasVlad(129))
        writeTargetData(0, 138, 0, enemyHasVlad(129))
      }
      // CORPSEWEED
      if (enemyHasVlad(158) > 0) {
        writeTargetData(0, 159, 0, enemyHasVlad(158))
      }
      // VENUS WEED
      if (enemyHasVlad(161) > 0) {
        writeTargetData(0, 162, 0, enemyHasVlad(161))
      }
      // MEDUSA HEAD
      if (enemyHasVlad(303) > 0) {
        writeTargetData(0, 304, 0, enemyHasVlad(303))
      }
      // BLUE VENUS WEED
      if (enemyHasVlad(392) > 0) {
        writeTargetData(0, 393, 0, enemyHasVlad(392))
      }
      // BONE ARK
      if (enemyHasVlad(45) > 0) {
        writeTargetData(0, 46, 0, enemyHasVlad(45))
      }
      // OROBOUROUS
      if (enemyHasVlad(141) > 0) {
        writeTargetData(0, 142, 0, enemyHasVlad(141))
        writeTargetData(0, 143, 0, enemyHasVlad(141))
		// enable drop
        data.writeChar(0xb7135, 0x24)
      }		
    }
    
    function checkForDropRateBoost() {
      if (bhmode > BHMODE.NORMAL) {
        // Buff item Drops for Hitman & Target Confirmed
        while (dindex < 397) {
          // Only change Item Drop Rates on Enemies without Vlads.
          if (enemyHasVlad(dindex) == 0) {
            offset = getEnemyOffset(dindex)
            data.writeShort(offset + 0x1e, 16)
            data.writeShort(offset + 0x20, 32)
          }
          dindex = dindex + 1
        }
      }		
    }
    
    // Execution
    if(bhmode > BHMODE.NORMAL) {
      // Vlad Drop Rate increased for Hitman & Target Confirmed
      VladDropRate = 256
    }
    selectTargets()
    writeTargetData(TargetHeartId,TargetHeartEnemyId, 0xf5560, 1)
    writeTargetData(TargetToothId,TargetToothEnemyId, 0xf558c, 2)
    writeTargetData(TargetRibId,TargetRibEnemyId, 0xf55b8, 3)
    writeTargetData(TargetRingId,TargetRingEnemyId, 0xf55e8, 4)
    writeTargetData(TargetEyeId,TargetEyeEnemyId, 0xf5614, 5)
    changeCardNames()
    handleDuplicateDefs()
    checkForDropRateBoost()
    
    return data
  }

  function alucardStatRando(rng, max) {
    // random between 0 and the maximum. Max will never be more than 98
    return Math.floor(rng() * max) + 1
  }

  function applyStartStatRandoPatches(rng, max) {
    const data = new checked()
    let offset
    let newStr
    let newCon
    let newInt
    let newLck
    const r2Assign = 0x34020000

    // console.log('STATS MAX: ' + parseInt(max))

    newStr = alucardStatRando(rng, max)
    newCon = alucardStatRando(rng, max)
    newInt = alucardStatRando(rng, max)
    newLck = alucardStatRando(rng, max)

    // console.log(newStr)
    // console.log(newCon)
    // console.log(newInt)
    // console.log(newLck)

    // console.log(numToHex(r2Assign + newStr))

    newStr = numToHex(r2Assign + newStr)
    newCon = numToHex(r2Assign + newCon)
    newInt = numToHex(r2Assign + newInt)
    newLck = numToHex(r2Assign + newLck)

    offset = 0x00119b6c
    offset = data.writeWord(offset, 0x3c018009)
    offset = data.writeWord(offset, newStr)
    offset += 0x4

    // console.log(numToHex(offset))

    offset = data.writeWord(offset, newCon)
    offset += 0x4

    // console.log(numToHex(offset))

    offset = data.writeWord(offset, newInt)
    offset += 0x4

    // console.log(numToHex(offset))

    offset = data.writeWord(offset, newLck)

    return data
  }

  // =========================================================================
  //  #region Website: Boolean
  // =========================================================================

  function applyEasyModePatches() {
    const data = new checked()
    let offset

    // Address for adding new inputs to gravity boots
    offset = 0x0012ca48
    // instructs the game to jump to the new command detection code
    offset = data.writeWord(offset, 0x08026232)
    data.writeWord(offset, 0x00000000)

    // Address for adding new inputs to soul steal
    offset = 0x0012da34
    // instructs the game to jump to the new command detection code
    offset = data.writeWord(offset, 0x08026234)
    data.writeWord(offset, 0x34040001)

    // Address for adding new inputs to tetra spirit
    offset = 0x0012d7a4
    // instructs the game to jump to the new command detection code
    offset = data.writeWord(offset, 0x08026234)
    data.writeWord(offset, 0x34040002)

    // Address for adding new inputs to hellfire
    offset = 0x0012d454
    // instructs the game to jump to the new command detection code
    offset = data.writeWord(offset, 0x08026234)
    data.writeWord(offset, 0x34040003)

    // 'add r17,4h' adds 4 frames of invincibility to everything which
    data.writeWord(0x0012a234, 0x26310004)
    // adds i-frames, including getting hit.
    return data
  }

  function applyFourBeastsPatches() {
    // console.log('dev's stash')

    const data = new checked()
    let offset

    // Apply Four Beasts Hook
    offset = 0x10b17c
    data.writeWord(offset, 0x08026780)

    // Apply Four Beasts Spell by MottZilla and eldri7ch
    offset = 0x3713218
    offset = data.writeWord(offset, 0x0c04296f)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x27bdffe0)
    offset = data.writeWord(offset, 0xafbf0010)
    offset = data.writeWord(offset, 0x0c0267d5)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x0c0267e6)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c088009)
    offset = data.writeWord(offset, 0x3406ffff)
    offset = data.writeWord(offset, 0x950f7490)
    offset = data.writeWord(offset, 0x3c0e8009)
    offset = data.writeWord(offset, 0x35ce9f3c)
    offset = data.writeWord(offset, 0x3c0d8009)
    offset = data.writeWord(offset, 0x35ad9f28)
    offset = data.writeWord(offset, 0x8da50000)
    offset = data.writeWord(offset, 0x31eff000)
    offset = data.writeWord(offset, 0x01c57021)
    offset = data.writeWord(offset, 0x01c57021)
    offset = data.writeWord(offset, 0x95cc0000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x11860008)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x15ec0004)
    offset = data.writeWord(offset, 0x34070014)
    offset = data.writeWord(offset, 0x24a50001)
    offset = data.writeWord(offset, 0xa5a50000)
    offset = data.writeWord(offset, 0xa5a70004)
    offset = data.writeWord(offset, 0x080267c6)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c0b8009)
    offset = data.writeWord(offset, 0x356b9f34)
    offset = data.writeWord(offset, 0x340c1000)
    offset = data.writeWord(offset, 0x3c0e8009)
    offset = data.writeWord(offset, 0x35ce9f30)
    offset = data.writeWord(offset, 0x8dc40000)
    offset = data.writeWord(offset, 0x158f0008)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x24840001)
    offset = data.writeWord(offset, 0xadc40000)
    offset = data.writeWord(offset, 0x3406001e)
    offset = data.writeWord(offset, 0xad660000)
    offset = data.writeWord(offset, 0xada60004)
    offset = data.writeWord(offset, 0x080267c6)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x2484ffd6)
    offset = data.writeWord(offset, 0x04810005)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0xada00000)
    offset = data.writeWord(offset, 0xa5a00004)
    offset = data.writeWord(offset, 0x080267c6)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x8d640000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x1080000d)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x2484ffff)
    offset = data.writeWord(offset, 0xad640000)
    offset = data.writeWord(offset, 0x34064000)
    offset = data.writeWord(offset, 0x14cf000a)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x950f7494)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x31ef0010)
    offset = data.writeWord(offset, 0x11e00005)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x0c026807)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0xada00000)
    offset = data.writeWord(offset, 0xa5a00004)
    offset = data.writeWord(offset, 0x8fbf0010)
    offset = data.writeWord(offset, 0x27bd0020)
    offset = data.writeWord(offset, 0x0803cc4f)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x30001000)
    offset = data.writeWord(offset, 0x60002000)
    offset = data.writeWord(offset, 0xc0004000)
    offset = data.writeWord(offset, 0x90008000)
    offset = data.writeWord(offset, 0xffff1000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c04800a)
    offset = data.writeWord(offset, 0x8c849f2c)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x10800008)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x2484ffff)
    offset = data.writeWord(offset, 0x3c0f8009)
    offset = data.writeWord(offset, 0x35ef9f2c)
    offset = data.writeWord(offset, 0xade40000)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x080267e4)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c048009)
    offset = data.writeWord(offset, 0x34849f28)
    offset = data.writeWord(offset, 0xac800000)
    offset = data.writeWord(offset, 0x03e00008)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c04800a)
    offset = data.writeWord(offset, 0x8c849f38)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x1080000c)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3406816e)
    offset = data.writeWord(offset, 0x3c098007)
    offset = data.writeWord(offset, 0x35290000)
    offset = data.writeWord(offset, 0x2484ffff)
    offset = data.writeWord(offset, 0x3c0f8009)
    offset = data.writeWord(offset, 0x35ef9f38)
    offset = data.writeWord(offset, 0xade40000)
    offset = data.writeWord(offset, 0xa52633ee)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x08026805)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c098007)
    offset = data.writeWord(offset, 0x35290000)
    offset = data.writeWord(offset, 0xa5203418)
    offset = data.writeWord(offset, 0xa5203420)
    offset = data.writeWord(offset, 0x952533ee)
    offset = data.writeWord(offset, 0x3406816e)
    offset = data.writeWord(offset, 0x14a60002)
    offset = data.writeWord(offset, 0x34048100)
    offset = data.writeWord(offset, 0xa52433ee)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c048010)
    offset = data.writeWord(offset, 0x3484bea8)
    offset = data.writeWord(offset, 0x3c05a040)
    offset = data.writeWord(offset, 0x34a50049)
    offset = data.writeWord(offset, 0xac850000)
    offset = data.writeWord(offset, 0x03e00008)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x3c098007)
    offset = data.writeWord(offset, 0x35290000)
    offset = data.writeWord(offset, 0x3c088009)
    offset = data.writeWord(offset, 0x35087bc0)
    offset = data.writeWord(offset, 0x91263404)
    offset = data.writeWord(offset, 0x34070002)
    offset = data.writeWord(offset, 0x14c7001b)
    offset = data.writeWord(offset, 0x8d07fff0)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x24e7ffba)
    offset = data.writeWord(offset, 0x04e00017)
    offset = data.writeWord(offset, 0x3c0f8009)
    offset = data.writeWord(offset, 0x35ef9f38)
    offset = data.writeWord(offset, 0x340404b0)
    offset = data.writeWord(offset, 0x8d050000)
    offset = data.writeWord(offset, 0xa5e40000)
    offset = data.writeWord(offset, 0xa5253418)
    offset = data.writeWord(offset, 0x34041400)
    offset = data.writeWord(offset, 0x340504ce)
    offset = data.writeWord(offset, 0x3406816e)
    offset = data.writeWord(offset, 0xa5243420)
    offset = data.writeWord(offset, 0xa5252f1c)
    offset = data.writeWord(offset, 0xa52633ee)
    offset = data.writeWord(offset, 0xad07fff0)
    offset = data.writeWord(offset, 0x340400ba)
    offset = data.writeWord(offset, 0x34050020)
    offset = data.writeWord(offset, 0xa5243484)
    offset = data.writeWord(offset, 0xad203428)
    offset = data.writeWord(offset, 0xad20342c)
    offset = data.writeWord(offset, 0xa5253404)
    offset = data.writeWord(offset, 0xa5203406)
    offset = data.writeWord(offset, 0x3c048010)
    offset = data.writeWord(offset, 0x3484bea8)
    offset = data.writeWord(offset, 0xac800000)
    offset = data.writeWord(offset, 0x03e00008)
    data.writeWord(offset, 0x00000000)

    return data
  }

  function applyForbiddenRouteShortcutPatches() {
    // console.log('dev's stash')

    const data = new checked()
    let offset

    // Apply Forbidden Route Shortcut
    offset = 0x49153b8
    offset = data.writeWord(offset, 0x023b023b)
    offset = data.writeWord(offset, 0x0000023a)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x02390000)
    data.writeWord(offset, 0x023b023b)

    offset = 0x4915478
    offset = data.writeWord(offset, 0x023c023c)
    offset = data.writeWord(offset, 0x0000023d)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x023c023c)

    offset = 0x491553e
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x003d003c)

    offset = 0x49155fe
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x0020001f)

    offset = 0x49156be
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x00240000)

    offset = 0x491577c
    offset = data.writeWord(offset, 0x023b0004)
    offset = data.writeWord(offset, 0x0000023a)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x00040000)

    offset = 0x491583c
    offset = data.writeWord(offset, 0x023c0004)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x00040000)

    offset = 0x49158fc
    offset = data.writeWord(offset, 0x00370004)
    offset = data.writeWord(offset, 0x00000041)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x00040000)

    offset = 0x49159be
    offset = data.writeWord(offset, 0x00070006)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x00000000)

    offset = 0x4915a80
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x00000000)

    offset = 0x4917d38
    offset = data.writeWord(offset, 0x00190019)
    offset = data.writeWord(offset, 0x00190019)
    offset = data.writeWord(offset, 0x00190019)
    offset = data.writeWord(offset, 0x00190019)
    data.writeWord(offset, 0x00190019)

    offset = 0x4917dfe
    offset = data.writeWord(offset, 0x006a0012)
    offset = data.writeWord(offset, 0x00490083)
    data.writeShort(offset, 0x0000)

    offset = 0x4917ebe
    offset = data.writeWord(offset, 0x006a0000)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x0000)

    offset = 0x4917f7e
    offset = data.writeWord(offset, 0x006a0000)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x00000012)

    offset = 0x491816e
    offset = data.writeWord(offset, 0x006a0000)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x00000096)

    offset = 0x491822e
    offset = data.writeWord(offset, 0x00180000)
    offset = data.writeWord(offset, 0x00190019)
    data.writeWord(offset, 0x0000001a)

    offset = 0x49182ee
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x0000006c)

    offset = 0x49183ae
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x0000006c)

    offset = 0x491846e
    offset = data.writeWord(offset, 0x00000012)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x0012006c)

    offset = 0x491852e
    offset = data.writeWord(offset, 0x00950012)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x0012006c)

    offset = 0x49185ee
    offset = data.writeWord(offset, 0x009c0095)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x0096006e)

    offset = 0x49186ae
    offset = data.writeWord(offset, 0x00190018)
    offset = data.writeWord(offset, 0x00190019)
    data.writeWord(offset, 0x001a0019)

    offset = 0x491876e
    offset = data.writeWord(offset, 0x0066006a)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x006c0066)

    offset = 0x491882e
    offset = data.writeWord(offset, 0x0066009c)
    offset = data.writeWord(offset, 0x00490083)
    data.writeWord(offset, 0x006e0066)

    // Forbidden Scroll Entity Remover
    offset = 0x048fcff4
    offset = data.writeWord(offset, 0x008005f0)
    offset = data.writeWord(offset, 0x00320011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fdf30
    offset = data.writeWord(offset, 0x008005f0)
    offset = data.writeWord(offset, 0x00320011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fcfb8
    offset = data.writeWord(offset, 0x018004f8)
    offset = data.writeWord(offset, 0x00300011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fe00c
    offset = data.writeWord(offset, 0x018004f8)
    offset = data.writeWord(offset, 0x00300011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fcfc2
    offset = data.writeWord(offset, 0x02a00500)
    offset = data.writeWord(offset, 0x00310011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fe0d4
    offset = data.writeWord(offset, 0x02a00500)
    offset = data.writeWord(offset, 0x00310011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fce78
    offset = data.writeWord(offset, 0x00800150)
    offset = data.writeWord(offset, 0x00300011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fdf26
    offset = data.writeWord(offset, 0x00800150)
    offset = data.writeWord(offset, 0x00300011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fce82
    offset = data.writeWord(offset, 0x01800150)
    offset = data.writeWord(offset, 0x00310011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fdfee
    offset = data.writeWord(offset, 0x01800150)
    offset = data.writeWord(offset, 0x00310011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fce32
    offset = data.writeWord(offset, 0x02800010)
    offset = data.writeWord(offset, 0x00300011)
    data.writeShort(offset, 0x0013)

    offset = 0x048fe034
    offset = data.writeWord(offset, 0x02800010)
    offset = data.writeWord(offset, 0x00300011)
    data.writeShort(offset, 0x0013)

    return data
  }

  function applyMuramasaMaxPatches() {
    // console.log('dev's stash')

    const data = new checked()
    let offset

    // Max Attack Muramasa by eldri7ch
    offset = 0x10d250
    offset = data.writeWord(offset, 0x3c04000e)
    data.writeWord(offset, 0x34846000)
    
    return data
  }

  function applyEntranceTrapDoorPatches() {
    // console.log('dev's stash')

    const data = new checked()
    let offset

    // Entrance Trap Door Tiles and Platforms by eldri7ch
    data.writeWord(0x540f22a, 0x05270526)
    data.writeShort(0x540f6dc, 0x04f6)
    data.writeShort(0x540f798, 0x04f6)
    data.writeShort(0x540f898, 0x04f6)
    data.writeShort(0x540fadc, 0x0554)
    data.writeShort(0x540fb98, 0x0554)
    data.writeShort(0x540fc98, 0x0554)

    // Entrance Trap Door Save Room Corrections'
    data.writeChar(0x53f8a8b, 0x2f)
    
    // Entrance Trap Door Opens by MottZilla
    offset = 0x5431030
    offset = data.writeWord(offset, 0x3c028009)
    offset = data.writeWord(offset, 0x90427974)
    offset = data.writeWord(offset, 0x34030003)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x00000000)
    data.writeWord(offset, 0x1043000c)
    
    // Entrance Trap Door Entity Slot Fix by MottZilla
    data.writeChar(0x53f8eb8, 0x12)
    data.writeChar(0x53f97a6, 0x12)

    return data
  }

  function applyBetterCrossPatches() {
    // console.log('dev's stash')

    const data = new checked()
    let offset
    
    // Holy Cross Fixes
    offset = 0x000b1036
    data.writeChar(offset, 0x82)  // heals hp with orbs
    offset = 0x000b10d6
    data.writeChar(offset, 0x82)  // heals hp with orbs
    offset = 0x000b102a
    data.writeChar(offset, 0x32)  // costs 50 Hearts
    
    return data
  }

  // Splash text; ASM by MottZilla, JS by 3snow_p7im, eldri7ch, and DotChris
  function applySplashText(rng, seasonAllowed) {
    // Acquire the month the code is run
    const month = new Date().getMonth() + 1
    let splashPhrases = []

    // check if seasonal phrases are allowed
    if (seasonAllowed) {
      // Establish different sets of phrases from constants.js
      // based on the month
      switch (month) {
      case 6:
        // Pride month
        splashPhrases = constants.prideSplashPhrases
        break
      default:
        // Any other month
        splashPhrases = constants.splashPhrases
        break
      }
    } else {
      splashPhrases = constants.splashPhrases
    }

    const data = new checked()
    let strId
    let strText
    let strLength
    let newXPos
    let offset
    // Identify Variables
    strId= Math.floor(rng() * Math.floor(splashPhrases.length))
    strText = splashPhrases[strId]
    strLength = strText.length
    newXPos = numToHex(0x3404004b + (180 - ((strLength * 8) / 2)))
    // Start writing the code - code by MottZilla
    // Title Screen Display Text through Debug
    offset = 0x4398ad0
    offset = data.writeWord(offset,0x3c04801b)
    offset = data.writeWord(offset,0x348448a8)
    offset = data.writeWord(offset,0x0c004657)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x2404ffff)
    offset = data.writeWord(offset,0x0c0045bf)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x34040020)
    offset = data.writeWord(offset,0x3c058003)
    offset = data.writeWord(offset,0xa0a4b768)
    // Y position for text (c1)
    offset = data.writeWord(offset,0x340400c1)
    offset = data.writeWord(offset,0xa0a4b76a)
    offset = data.writeWord(offset,0x3c028009)
    offset = data.writeWord(offset,0x94427494)
    offset = data.writeWord(offset,0x0806d200)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x040f809)
    offset = data.writeWord(offset,0x3404063d)
    offset = data.writeWord(offset,0x3c048002)
    offset = data.writeWord(offset,0x3484b768)
    offset = data.writeWord(offset,0x34050008)
    offset = data.writeWord(offset,0x34060080)
    offset = data.writeWord(offset,0xa4850000)
    offset = data.writeWord(offset,0xa4860002)
    offset = data.writeWord(offset,0x0806d208)
    offset = data.writeWord(offset,0x00)
    offset = data.writeWord(offset,0x07845)
    // Write Text Hook
    offset = 0x439895c
    offset = data.writeWord(offset, 0x0806d20e)
    offset = data.writeWord(offset, 0x00000000)
    // Write Text Position Reset Hook
    offset = 0x4398aac
    offset = data.writeWord(offset, 0x0806D220)
    offset = data.writeWord(offset, 0x00000000)
    // Write the new X pos for the text
    offset = 0x4398af0
    data.writeWord(offset, newXPos)
    // Write the text
    let i = 0
    let strHex = []
    // Convert each character of the text to hex code.
    // Loops through each character in the string and assigns
    // a hex code for that character to be written.
    // Code runs as long as the string still has characters in it
    while (i < (strLength)) {
      // Run if the character is not the end of the string
      if (i < strLength) {
        // Check for apostrophes
        if (strText[i] == '\\') {
          strhex[i] = 0x27
        } else {
          // If it's not an apostrophe, write the hex code for the text
          strHex[i] = strText.charCodeAt(i)
        }
      } else {
        // If it IS the end of the string, add a termination 0x00
        strHex[i] = 0x00
      }
      // advance the integer in 'i'
      i++
    }
    // perform the write
    offset = 0x4398b40
    // add an additional termination 0x00 in case the past one failed
    strHex[strLength + 1] = 0x00
    // actually write the text we need
    offset = data.writeString(offset, strHex)
    // I know, it seems redundant, but add an additional termination 0x00
    offset = data.writeChar(offset, 0x00)
    
    // This space is for making changes based on which splash text appeared.
    // Sometimes this is to change graphics for tournament winners or other 
    // special mentions.

    // switch (strId) {
    //   case 1:
    //   case 3:
    //     // Dr4gonBlitz
    //     // Name the Eggplant Parmesan
    //     offset = 0x000f32d4
    //     offset = data.writeWord(offset, 0x50474725)
    //     offset = data.writeWord(offset, 0x544E414C)
    //     offset = data.writeWord(offset, 0x52415000)
    //     data.writeWord(offset, 0x0000FF4D)
    //     // Desccribe the Eggplan Parmesan
    //     offset = 0x000f33d4
    //     offset = data.writeWord(offset, 0x49206E41)
    //     offset = data.writeWord(offset, 0x696C6174)
    //     offset = data.writeWord(offset, 0x63206E61)
    //     offset = data.writeWord(offset, 0x7373616C)
    //     offset = data.writeWord(offset, 0x81206369)
    //     offset = data.writeWord(offset, 0x6573756D)
    //     offset = data.writeWord(offset, 0x00006E81)
    //     data.writeWord(offset, 0x00000000)
    //     // Sprite the Eggplan Parmesan
    //   case 2:
    //   case 7:
    //     // JupiterClimb
    //     // Name the Fried Fish
        
    //     // Describe the Fried Fish

    //     // Sprite the Fried Fish
    //   case 4:
    //   case 8:
    //     // the__swarm
    //     // Name the 
        
    //     // Describe the 
        
    //     // Sprite the 
    //   case 5:
    //   case 9:
    //     // DerDrach
    //     // Name the 
        
    //     // Describe the 
        
    //     // Sprite the 
    //   case 6:
    //     // asdheyb
    //     // Name the 
        
    //     // Describe the 
        
    //     // Sprite the 
    //   case 10:
    //     // Renantrl
    //     // Name the Acai Palm
    //     offset = 0x000f33f0
    //     offset = data.writeWord(offset, 0x49414321)
    //     offset = data.writeWord(offset, 0x4C415000)
    //     data.writeWord(offset, 0xFF4D)
    //     // Desccribe the Acai Palm
    //     offset = 0x000f32b4
    //     offset = data.writeWord(offset, 0x68746957)
    //     offset = data.writeWord(offset, 0x72656220)
    //     offset = data.writeWord(offset, 0x73656972)
    //     offset = data.writeWord(offset, 0x646E6120)
    //     offset = data.writeWord(offset, 0x6E616220)
    //     offset = data.writeWord(offset, 0x00616E61)
    //     data.writeWord(offset, 0x00000000)
    //     // Sprite the Acai Palm
    // }

    return data
  }

  function applyListOfNames() {
    const data = new checked()
    let offset

    offset = 0x0438E098
    offset = data.writeWord(offset,0x414e4926)
    offset = data.writeWord(offset,0x5527004c)
    offset = data.writeWord(offset,0xff445241)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x45554c22)
    offset = data.writeWord(offset,0x554c2100)
    offset = data.writeWord(offset,0x35004152)
    offset = data.writeWord(offset,0x00ff454e)
    offset = data.writeWord(offset,0x4f4e492d)
    offset = data.writeWord(offset,0x52554154)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4e495033)
    offset = data.writeWord(offset,0x41452800)
    offset = data.writeWord(offset,0x0000ff44)
    offset = data.writeWord(offset,0x50504f24)
    offset = data.writeWord(offset,0x4147454c)
    offset = data.writeWord(offset,0x5245474e)
    offset = data.writeWord(offset,0x14562c00)
    offset = data.writeWord(offset,0x0000ff10)
    offset = data.writeWord(offset,0x00454834)
    offset = data.writeWord(offset,0x41455223)
    offset = data.writeWord(offset,0x45525554)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x5544452d)
    offset = data.writeWord(offset,0x00ff4153)
    offset = data.writeWord(offset,0x42524523)
    offset = data.writeWord(offset,0x53555245)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x54414524)
    offset = data.writeWord(offset,0x0000ff48)
    offset = data.writeWord(offset,0x46414833)
    offset = data.writeWord(offset,0x0000ff54)
    offset = data.writeWord(offset,0x4c4c492b)
    offset = data.writeWord(offset,0x26005245)
    offset = data.writeWord(offset,0xff485349)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x43435533)
    offset = data.writeWord(offset,0x53554255)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454b4126)
    offset = data.writeWord(offset,0x50593300)
    offset = data.writeWord(offset,0x00ff4148)
    offset = data.writeWord(offset,0x454b4126)
    offset = data.writeWord(offset,0x4c413200)
    offset = data.writeWord(offset,0x00ff4850)
    offset = data.writeWord(offset,0x454b4126)
    offset = data.writeWord(offset,0x41522700)
    offset = data.writeWord(offset,0x00ff544e)
    offset = data.writeWord(offset,0x4c454522)
    offset = data.writeWord(offset,0x5542455a)
    offset = data.writeWord(offset,0x0000ff42)
    offset = data.writeWord(offset,0xff55592b)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x52414333)
    offset = data.writeWord(offset,0x4f524345)
    offset = data.writeWord(offset,0x0000ff57)
    offset = data.writeWord(offset,0x48434932)
    offset = data.writeWord(offset,0x00524554)
    offset = data.writeWord(offset,0x4d4c4522)
    offset = data.writeWord(offset,0xff544e4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x48435221)
    offset = data.writeWord(offset,0x00ff5245)
    offset = data.writeWord(offset,0x5544452d)
    offset = data.writeWord(offset,0x28004153)
    offset = data.writeWord(offset,0xff444145)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x50504928)
    offset = data.writeWord(offset,0x5952474f)
    offset = data.writeWord(offset,0x00ff4850)
    offset = data.writeWord(offset,0x4947452c)
    offset = data.writeWord(offset,0x00ff4e4f)
    offset = data.writeWord(offset,0x4c594333)
    offset = data.writeWord(offset,0x3400414c)
    offset = data.writeWord(offset,0xff4c4941)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4c594333)
    offset = data.writeWord(offset,0x00ff414c)
    offset = data.writeWord(offset,0x4c4c4122)
    offset = data.writeWord(offset,0xff4e4f4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0xff504d29)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x504c412d)
    offset = data.writeWord(offset,0xff534148)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x48534926)
    offset = data.writeWord(offset,0x41452800)
    offset = data.writeWord(offset,0x0000ff44)
    offset = data.writeWord(offset,0x4e414927)
    offset = data.writeWord(offset,0x41220054)
    offset = data.writeWord(offset,0x0000ff54)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x2100474e)
    offset = data.writeWord(offset,0x524f4d52)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4d4d552d)
    offset = data.writeWord(offset,0x0000ff59)
    offset = data.writeWord(offset,0x004e4934)
    offset = data.writeWord(offset,0xff4e412d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4e4f492c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4e414927)
    offset = data.writeWord(offset,0x48270054)
    offset = data.writeWord(offset,0xff54534f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x42494127)
    offset = data.writeWord(offset,0x00ff4e4f)
    offset = data.writeWord(offset,0x50504f24)
    offset = data.writeWord(offset,0x4147454c)
    offset = data.writeWord(offset,0x5245474e)
    offset = data.writeWord(offset,0x11562c00)
    offset = data.writeWord(offset,0x0000ff10)
    offset = data.writeWord(offset,0x50414537)
    offset = data.writeWord(offset,0x24004e4f)
    offset = data.writeWord(offset,0x49544349)
    offset = data.writeWord(offset,0x52414e4f)
    offset = data.writeWord(offset,0x0000ff59)
    offset = data.writeWord(offset,0x53525523)
    offset = data.writeWord(offset,0x4f230045)
    offset = data.writeWord(offset,0x00ff4544)
    offset = data.writeWord(offset,0x474f4c33)
    offset = data.writeWord(offset,0x00ff4152)
    offset = data.writeWord(offset,0x50524128)
    offset = data.writeWord(offset,0x0000ff59)
    offset = data.writeWord(offset,0x4c495625)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x49564524)
    offset = data.writeWord(offset,0x0000ff4c)
    offset = data.writeWord(offset,0x43544937)
    offset = data.writeWord(offset,0x0000ff48)
    offset = data.writeWord(offset,0x53414c21)
    offset = data.writeWord(offset,0xff524f54)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454d452e)
    offset = data.writeWord(offset,0xff534953)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x424f4b35)
    offset = data.writeWord(offset,0xff4b4341)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x47415a21)
    offset = data.writeWord(offset,0xff4c4148)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4f494c21)
    offset = data.writeWord(offset,0x4e4d5552)
    offset = data.writeWord(offset,0x00ff5341)
    offset = data.writeWord(offset,0x5a4f5226)
    offset = data.writeWord(offset,0x28004e45)
    offset = data.writeWord(offset,0xff464c41)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4d552a00)
    offset = data.writeWord(offset,0xff524550)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x0044552d)
    offset = data.writeWord(offset,0xff4e412d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4e414927)
    offset = data.writeWord(offset,0x4b330054)
    offset = data.writeWord(offset,0x54454c45)
    offset = data.writeWord(offset,0x00ff4e4f)
    offset = data.writeWord(offset,0x45524537)
    offset = data.writeWord(offset,0x464c4f57)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x41524127)
    offset = data.writeWord(offset,0x48544f4d)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4d414c21)
    offset = data.writeWord(offset,0x43495241)
    offset = data.writeWord(offset,0x494e3300)
    offset = data.writeWord(offset,0xff524550)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x544c4f30)
    offset = data.writeWord(offset,0x45475245)
    offset = data.writeWord(offset,0xff545349)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x00444532)
    offset = data.writeWord(offset,0x53414d33)
    offset = data.writeWord(offset,0xff524548)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4b525527)
    offset = data.writeWord(offset,0x2d004148)
    offset = data.writeWord(offset,0x45545341)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x4d4d4128)
    offset = data.writeWord(offset,0x33005245)
    offset = data.writeWord(offset,0x454b4148)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x4b495033)
    offset = data.writeWord(offset,0x22004445)
    offset = data.writeWord(offset,0xff4c4c41)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4e4f4823)
    offset = data.writeWord(offset,0x4e4f4843)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4e414c33)
    offset = data.writeWord(offset,0x55270054)
    offset = data.writeWord(offset,0x45445241)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x42493200)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x41464e21)
    offset = data.writeWord(offset,0x494c4755)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x43415224)
    offset = data.writeWord(offset,0xff414c55)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4b434f32)
    offset = data.writeWord(offset,0x4d522100)
    offset = data.writeWord(offset,0x00ff524f)
    offset = data.writeWord(offset,0x424d4f22)
    offset = data.writeWord(offset,0x4d522100)
    offset = data.writeWord(offset,0x00ff524f)
    offset = data.writeWord(offset,0x52554c21)
    offset = data.writeWord(offset,0x4e350041)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x50524f23)
    offset = data.writeWord(offset,0x45574553)
    offset = data.writeWord(offset,0x00ff4445)
    offset = data.writeWord(offset,0xff454e35)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x534f4827)
    offset = data.writeWord(offset,0x0000ff54)
    offset = data.writeWord(offset,0x50554823)
    offset = data.writeWord(offset,0x42414341)
    offset = data.writeWord(offset,0x00ff4152)
    offset = data.writeWord(offset,0x524e4526)
    offset = data.writeWord(offset,0x32005249)
    offset = data.writeWord(offset,0x52454449)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x524e4526)
    offset = data.writeWord(offset,0x00ff5249)
    offset = data.writeWord(offset,0x4c4c5524)
    offset = data.writeWord(offset,0x4e414841)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x47415224)
    offset = data.writeWord(offset,0x32004e4f)
    offset = data.writeWord(offset,0x52454449)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x424f522f)
    offset = data.writeWord(offset,0x4f52554f)
    offset = data.writeWord(offset,0x32005355)
    offset = data.writeWord(offset,0x52454449)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x424f522f)
    offset = data.writeWord(offset,0x4f52554f)
    offset = data.writeWord(offset,0x00ff5355)
    offset = data.writeWord(offset,0x41455033)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x524f5733)
    offset = data.writeWord(offset,0x0000ff44)
    offset = data.writeWord(offset,0x454c5532)
    offset = data.writeWord(offset,0x57330052)
    offset = data.writeWord(offset,0x0044524f)
    offset = data.writeWord(offset,0x1200562c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x44414524)
    offset = data.writeWord(offset,0x4f523400)
    offset = data.writeWord(offset,0x5245504f)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x48504922)
    offset = data.writeWord(offset,0xff4e4f52)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454c5532)
    offset = data.writeWord(offset,0x57330052)
    offset = data.writeWord(offset,0x0044524f)
    offset = data.writeWord(offset,0x1100562c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454c5532)
    offset = data.writeWord(offset,0x57330052)
    offset = data.writeWord(offset,0x0044524f)
    offset = data.writeWord(offset,0x1300562c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x2200474e)
    offset = data.writeWord(offset,0xff454e4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x41452200)
    offset = data.writeWord(offset,0xff52454d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x44414c22)
    offset = data.writeWord(offset,0x2e005345)
    offset = data.writeWord(offset,0x4349564f)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x414c2200)
    offset = data.writeWord(offset,0xff534544)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4c554b33)
    offset = data.writeWord(offset,0x0000ff4c)
    offset = data.writeWord(offset,0x43434f33)
    offset = data.writeWord(offset,0x22005245)
    offset = data.writeWord(offset,0x00ff594f)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x45503300)
    offset = data.writeWord(offset,0x00ff5241)
    offset = data.writeWord(offset,0x4f524834)
    offset = data.writeWord(offset,0x412d0057)
    offset = data.writeWord(offset,0x52455453)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x43414c22)
    offset = data.writeWord(offset,0x5223004b)
    offset = data.writeWord(offset,0x00ff574f)
    offset = data.writeWord(offset,0x45554c22)
    offset = data.writeWord(offset,0x4f522300)
    offset = data.writeWord(offset,0x0000ff57)
    offset = data.writeWord(offset,0x424d4f34)
    offset = data.writeWord(offset,0x4e4f5453)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x56415227)
    offset = data.writeWord(offset,0x452b0045)
    offset = data.writeWord(offset,0x52455045)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x424d4f3a)
    offset = data.writeWord(offset,0x00ff4549)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x43522100)
    offset = data.writeWord(offset,0xff524548)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x474f5226)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x44414f34)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4c4f3300)
    offset = data.writeWord(offset,0x52454944)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4f444f24)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4e552700)
    offset = data.writeWord(offset,0xff4e414d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x5a4f5226)
    offset = data.writeWord(offset,0x33004e45)
    offset = data.writeWord(offset,0x45444148)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x56414528)
    offset = data.writeWord(offset,0x52210059)
    offset = data.writeWord(offset,0xff524f4d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x47494e2b)
    offset = data.writeWord(offset,0x00ff5448)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4c493000)
    offset = data.writeWord(offset,0xff52414c)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4f544325)
    offset = data.writeWord(offset,0x53414c50)
    offset = data.writeWord(offset,0x0000ff4d)
    offset = data.writeWord(offset,0x004e412d)
    offset = data.writeWord(offset,0x45544125)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x45502100)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x49545221)
    offset = data.writeWord(offset,0x49544142)
    offset = data.writeWord(offset,0xff454152)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4d414c26)
    offset = data.writeWord(offset,0x45240045)
    offset = data.writeWord(offset,0xff4e4f4d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x43534924)
    offset = data.writeWord(offset,0x4d522100)
    offset = data.writeWord(offset,0x00ff524f)
    offset = data.writeWord(offset,0x4c454b33)
    offset = data.writeWord(offset,0x4e4f5445)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x55444d21)
    offset = data.writeWord(offset,0x41494353)
    offset = data.writeWord(offset,0x0000ff53)
    offset = data.writeWord(offset,0x00444532)
    offset = data.writeWord(offset,0x4c454b33)
    offset = data.writeWord(offset,0x4e4f5445)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x414c2600)
    offset = data.writeWord(offset,0x00ff4c49)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x3300474e)
    offset = data.writeWord(offset,0x4c4c554b)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4d494c33)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x4752412c)
    offset = data.writeWord(offset,0x4c330045)
    offset = data.writeWord(offset,0xff454d49)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0xff544122)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4e413000)
    offset = data.writeWord(offset,0x52454854)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4f524c2f)
    offset = data.writeWord(offset,0x0000ff58)
    offset = data.writeWord(offset,0x4c4c492b)
    offset = data.writeWord(offset,0x24005245)
    offset = data.writeWord(offset,0xff4c4c4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x41454c26)
    offset = data.writeWord(offset,0x44493200)
    offset = data.writeWord(offset,0x00ff5245)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4b522100)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x54494837)
    offset = data.writeWord(offset,0x52240045)
    offset = data.writeWord(offset,0x4e4f4741)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x00444552)
    offset = data.writeWord(offset,0x41454c26)
    offset = data.writeWord(offset,0xff4e414d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x41454c26)
    offset = data.writeWord(offset,0x4e412d00)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4b524124)
    offset = data.writeWord(offset,0x54432f00)
    offset = data.writeWord(offset,0x5355504f)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x43414c22)
    offset = data.writeWord(offset,0x4130004b)
    offset = data.writeWord(offset,0x4548544e)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x41455227)
    offset = data.writeWord(offset,0x52210054)
    offset = data.writeWord(offset,0xff524f4d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4f544123)
    offset = data.writeWord(offset,0x50454c42)
    offset = data.writeWord(offset,0x00ff5341)
    offset = data.writeWord(offset,0x4d52452d)
    offset = data.writeWord(offset,0x00ff4e41)
    offset = data.writeWord(offset,0x5353452c)
    offset = data.writeWord(offset,0x24005245)
    offset = data.writeWord(offset,0x4e4f4d45)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0xff4c572f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x004c572f)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x48504d21)
    offset = data.writeWord(offset,0x41425349)
    offset = data.writeWord(offset,0xff414e45)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x3a00474e)
    offset = data.writeWord(offset,0x49424d4f)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x424d4f3a)
    offset = data.writeWord(offset,0x33004549)
    offset = data.writeWord(offset,0x49444c4f)
    offset = data.writeWord(offset,0x00ff5245)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4f4f2200)
    offset = data.writeWord(offset,0x4152454d)
    offset = data.writeWord(offset,0x00ff474e)
    offset = data.writeWord(offset,0x54434936)
    offset = data.writeWord(offset,0x0059524f)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x00455821)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x0000ff52)

    offset = 0x000F5900
    offset = data.writeWord(offset,0x414e4926)
    offset = data.writeWord(offset,0x5527004c)
    offset = data.writeWord(offset,0xff445241)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x45554c22)
    offset = data.writeWord(offset,0x554c2100)
    offset = data.writeWord(offset,0x35004152)
    offset = data.writeWord(offset,0x00ff454e)
    offset = data.writeWord(offset,0x4f4e492d)
    offset = data.writeWord(offset,0x52554154)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4e495033)
    offset = data.writeWord(offset,0x41452800)
    offset = data.writeWord(offset,0x0000ff44)
    offset = data.writeWord(offset,0x50504f24)
    offset = data.writeWord(offset,0x4147454c)
    offset = data.writeWord(offset,0x5245474e)
    offset = data.writeWord(offset,0x14562c00)
    offset = data.writeWord(offset,0x0000ff10)
    offset = data.writeWord(offset,0x00454834)
    offset = data.writeWord(offset,0x41455223)
    offset = data.writeWord(offset,0x45525554)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x5544452d)
    offset = data.writeWord(offset,0x00ff4153)
    offset = data.writeWord(offset,0x42524523)
    offset = data.writeWord(offset,0x53555245)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x54414524)
    offset = data.writeWord(offset,0x0000ff48)
    offset = data.writeWord(offset,0x46414833)
    offset = data.writeWord(offset,0x0000ff54)
    offset = data.writeWord(offset,0x4c4c492b)
    offset = data.writeWord(offset,0x26005245)
    offset = data.writeWord(offset,0xff485349)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x43435533)
    offset = data.writeWord(offset,0x53554255)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454b4126)
    offset = data.writeWord(offset,0x50593300)
    offset = data.writeWord(offset,0x00ff4148)
    offset = data.writeWord(offset,0x454b4126)
    offset = data.writeWord(offset,0x4c413200)
    offset = data.writeWord(offset,0x00ff4850)
    offset = data.writeWord(offset,0x454b4126)
    offset = data.writeWord(offset,0x41522700)
    offset = data.writeWord(offset,0x00ff544e)
    offset = data.writeWord(offset,0x4c454522)
    offset = data.writeWord(offset,0x5542455a)
    offset = data.writeWord(offset,0x0000ff42)
    offset = data.writeWord(offset,0xff55592b)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x52414333)
    offset = data.writeWord(offset,0x4f524345)
    offset = data.writeWord(offset,0x0000ff57)
    offset = data.writeWord(offset,0x48434932)
    offset = data.writeWord(offset,0x00524554)
    offset = data.writeWord(offset,0x4d4c4522)
    offset = data.writeWord(offset,0xff544e4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x48435221)
    offset = data.writeWord(offset,0x00ff5245)
    offset = data.writeWord(offset,0x5544452d)
    offset = data.writeWord(offset,0x28004153)
    offset = data.writeWord(offset,0xff444145)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x50504928)
    offset = data.writeWord(offset,0x5952474f)
    offset = data.writeWord(offset,0x00ff4850)
    offset = data.writeWord(offset,0x4947452c)
    offset = data.writeWord(offset,0x00ff4e4f)
    offset = data.writeWord(offset,0x4c594333)
    offset = data.writeWord(offset,0x3400414c)
    offset = data.writeWord(offset,0xff4c4941)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4c594333)
    offset = data.writeWord(offset,0x00ff414c)
    offset = data.writeWord(offset,0x4c4c4122)
    offset = data.writeWord(offset,0xff4e4f4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0xff504d29)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x504c412d)
    offset = data.writeWord(offset,0xff534148)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x48534926)
    offset = data.writeWord(offset,0x41452800)
    offset = data.writeWord(offset,0x0000ff44)
    offset = data.writeWord(offset,0x4e414927)
    offset = data.writeWord(offset,0x41220054)
    offset = data.writeWord(offset,0x0000ff54)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x2100474e)
    offset = data.writeWord(offset,0x524f4d52)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4d4d552d)
    offset = data.writeWord(offset,0x0000ff59)
    offset = data.writeWord(offset,0x004e4934)
    offset = data.writeWord(offset,0xff4e412d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4e4f492c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4e414927)
    offset = data.writeWord(offset,0x48270054)
    offset = data.writeWord(offset,0xff54534f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x42494127)
    offset = data.writeWord(offset,0x00ff4e4f)
    offset = data.writeWord(offset,0x50504f24)
    offset = data.writeWord(offset,0x4147454c)
    offset = data.writeWord(offset,0x5245474e)
    offset = data.writeWord(offset,0x11562c00)
    offset = data.writeWord(offset,0x0000ff10)
    offset = data.writeWord(offset,0x50414537)
    offset = data.writeWord(offset,0x24004e4f)
    offset = data.writeWord(offset,0x49544349)
    offset = data.writeWord(offset,0x52414e4f)
    offset = data.writeWord(offset,0x0000ff59)
    offset = data.writeWord(offset,0x53525523)
    offset = data.writeWord(offset,0x4f230045)
    offset = data.writeWord(offset,0x00ff4544)
    offset = data.writeWord(offset,0x474f4c33)
    offset = data.writeWord(offset,0x00ff4152)
    offset = data.writeWord(offset,0x50524128)
    offset = data.writeWord(offset,0x0000ff59)
    offset = data.writeWord(offset,0x4c495625)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x49564524)
    offset = data.writeWord(offset,0x0000ff4c)
    offset = data.writeWord(offset,0x43544937)
    offset = data.writeWord(offset,0x0000ff48)
    offset = data.writeWord(offset,0x53414c21)
    offset = data.writeWord(offset,0xff524f54)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454d452e)
    offset = data.writeWord(offset,0xff534953)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x424f4b35)
    offset = data.writeWord(offset,0xff4b4341)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x47415a21)
    offset = data.writeWord(offset,0xff4c4148)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4f494c21)
    offset = data.writeWord(offset,0x4e4d5552)
    offset = data.writeWord(offset,0x00ff5341)
    offset = data.writeWord(offset,0x5a4f5226)
    offset = data.writeWord(offset,0x28004e45)
    offset = data.writeWord(offset,0xff464c41)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4d552a00)
    offset = data.writeWord(offset,0xff524550)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x0044552d)
    offset = data.writeWord(offset,0xff4e412d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4e414927)
    offset = data.writeWord(offset,0x4b330054)
    offset = data.writeWord(offset,0x54454c45)
    offset = data.writeWord(offset,0x00ff4e4f)
    offset = data.writeWord(offset,0x45524537)
    offset = data.writeWord(offset,0x464c4f57)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x41524127)
    offset = data.writeWord(offset,0x48544f4d)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4d414c21)
    offset = data.writeWord(offset,0x43495241)
    offset = data.writeWord(offset,0x494e3300)
    offset = data.writeWord(offset,0xff524550)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x544c4f30)
    offset = data.writeWord(offset,0x45475245)
    offset = data.writeWord(offset,0xff545349)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x00444532)
    offset = data.writeWord(offset,0x53414d33)
    offset = data.writeWord(offset,0xff524548)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4b525527)
    offset = data.writeWord(offset,0x2d004148)
    offset = data.writeWord(offset,0x45545341)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x4d4d4128)
    offset = data.writeWord(offset,0x33005245)
    offset = data.writeWord(offset,0x454b4148)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x4b495033)
    offset = data.writeWord(offset,0x22004445)
    offset = data.writeWord(offset,0xff4c4c41)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4e4f4823)
    offset = data.writeWord(offset,0x4e4f4843)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4e414c33)
    offset = data.writeWord(offset,0x55270054)
    offset = data.writeWord(offset,0x45445241)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x42493200)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x41464e21)
    offset = data.writeWord(offset,0x494c4755)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x43415224)
    offset = data.writeWord(offset,0xff414c55)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4b434f32)
    offset = data.writeWord(offset,0x4d522100)
    offset = data.writeWord(offset,0x00ff524f)
    offset = data.writeWord(offset,0x424d4f22)
    offset = data.writeWord(offset,0x4d522100)
    offset = data.writeWord(offset,0x00ff524f)
    offset = data.writeWord(offset,0x52554c21)
    offset = data.writeWord(offset,0x4e350041)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x50524f23)
    offset = data.writeWord(offset,0x45574553)
    offset = data.writeWord(offset,0x00ff4445)
    offset = data.writeWord(offset,0xff454e35)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x534f4827)
    offset = data.writeWord(offset,0x0000ff54)
    offset = data.writeWord(offset,0x50554823)
    offset = data.writeWord(offset,0x42414341)
    offset = data.writeWord(offset,0x00ff4152)
    offset = data.writeWord(offset,0x524e4526)
    offset = data.writeWord(offset,0x32005249)
    offset = data.writeWord(offset,0x52454449)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x524e4526)
    offset = data.writeWord(offset,0x00ff5249)
    offset = data.writeWord(offset,0x4c4c5524)
    offset = data.writeWord(offset,0x4e414841)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x47415224)
    offset = data.writeWord(offset,0x32004e4f)
    offset = data.writeWord(offset,0x52454449)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x424f522f)
    offset = data.writeWord(offset,0x4f52554f)
    offset = data.writeWord(offset,0x32005355)
    offset = data.writeWord(offset,0x52454449)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x424f522f)
    offset = data.writeWord(offset,0x4f52554f)
    offset = data.writeWord(offset,0x00ff5355)
    offset = data.writeWord(offset,0x41455033)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x524f5733)
    offset = data.writeWord(offset,0x0000ff44)
    offset = data.writeWord(offset,0x454c5532)
    offset = data.writeWord(offset,0x57330052)
    offset = data.writeWord(offset,0x0044524f)
    offset = data.writeWord(offset,0x1200562c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x44414524)
    offset = data.writeWord(offset,0x4f523400)
    offset = data.writeWord(offset,0x5245504f)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x48504922)
    offset = data.writeWord(offset,0xff4e4f52)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454c5532)
    offset = data.writeWord(offset,0x57330052)
    offset = data.writeWord(offset,0x0044524f)
    offset = data.writeWord(offset,0x1100562c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454c5532)
    offset = data.writeWord(offset,0x57330052)
    offset = data.writeWord(offset,0x0044524f)
    offset = data.writeWord(offset,0x1300562c)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x2200474e)
    offset = data.writeWord(offset,0xff454e4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x41452200)
    offset = data.writeWord(offset,0xff52454d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x44414c22)
    offset = data.writeWord(offset,0x2e005345)
    offset = data.writeWord(offset,0x4349564f)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x414c2200)
    offset = data.writeWord(offset,0xff534544)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4c554b33)
    offset = data.writeWord(offset,0x0000ff4c)
    offset = data.writeWord(offset,0x43434f33)
    offset = data.writeWord(offset,0x22005245)
    offset = data.writeWord(offset,0x00ff594f)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x45503300)
    offset = data.writeWord(offset,0x00ff5241)
    offset = data.writeWord(offset,0x4f524834)
    offset = data.writeWord(offset,0x412d0057)
    offset = data.writeWord(offset,0x52455453)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x43414c22)
    offset = data.writeWord(offset,0x5223004b)
    offset = data.writeWord(offset,0x00ff574f)
    offset = data.writeWord(offset,0x45554c22)
    offset = data.writeWord(offset,0x4f522300)
    offset = data.writeWord(offset,0x0000ff57)
    offset = data.writeWord(offset,0x424d4f34)
    offset = data.writeWord(offset,0x4e4f5453)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x56415227)
    offset = data.writeWord(offset,0x452b0045)
    offset = data.writeWord(offset,0x52455045)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x424d4f3a)
    offset = data.writeWord(offset,0x00ff4549)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x43522100)
    offset = data.writeWord(offset,0xff524548)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x474f5226)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x44414f34)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4c4f3300)
    offset = data.writeWord(offset,0x52454944)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4f444f24)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4e552700)
    offset = data.writeWord(offset,0xff4e414d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x5a4f5226)
    offset = data.writeWord(offset,0x33004e45)
    offset = data.writeWord(offset,0x45444148)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x56414528)
    offset = data.writeWord(offset,0x52210059)
    offset = data.writeWord(offset,0xff524f4d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x47494e2b)
    offset = data.writeWord(offset,0x00ff5448)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4c493000)
    offset = data.writeWord(offset,0xff52414c)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4f544325)
    offset = data.writeWord(offset,0x53414c50)
    offset = data.writeWord(offset,0x0000ff4d)
    offset = data.writeWord(offset,0x004e412d)
    offset = data.writeWord(offset,0x45544125)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x45502100)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x49545221)
    offset = data.writeWord(offset,0x49544142)
    offset = data.writeWord(offset,0xff454152)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4d414c26)
    offset = data.writeWord(offset,0x45240045)
    offset = data.writeWord(offset,0xff4e4f4d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x43534924)
    offset = data.writeWord(offset,0x4d522100)
    offset = data.writeWord(offset,0x00ff524f)
    offset = data.writeWord(offset,0x4c454b33)
    offset = data.writeWord(offset,0x4e4f5445)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x55444d21)
    offset = data.writeWord(offset,0x41494353)
    offset = data.writeWord(offset,0x0000ff53)
    offset = data.writeWord(offset,0x00444532)
    offset = data.writeWord(offset,0x4c454b33)
    offset = data.writeWord(offset,0x4e4f5445)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x414c2600)
    offset = data.writeWord(offset,0x00ff4c49)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x3300474e)
    offset = data.writeWord(offset,0x4c4c554b)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4d494c33)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x4752412c)
    offset = data.writeWord(offset,0x4c330045)
    offset = data.writeWord(offset,0xff454d49)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0xff544122)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4e413000)
    offset = data.writeWord(offset,0x52454854)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4f524c2f)
    offset = data.writeWord(offset,0x0000ff58)
    offset = data.writeWord(offset,0x4c4c492b)
    offset = data.writeWord(offset,0x24005245)
    offset = data.writeWord(offset,0xff4c4c4f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x41454c26)
    offset = data.writeWord(offset,0x44493200)
    offset = data.writeWord(offset,0x00ff5245)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4b522100)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x54494837)
    offset = data.writeWord(offset,0x52240045)
    offset = data.writeWord(offset,0x4e4f4741)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x00444552)
    offset = data.writeWord(offset,0x41454c26)
    offset = data.writeWord(offset,0xff4e414d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x41454c26)
    offset = data.writeWord(offset,0x4e412d00)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x4b524124)
    offset = data.writeWord(offset,0x54432f00)
    offset = data.writeWord(offset,0x5355504f)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0x43414c22)
    offset = data.writeWord(offset,0x4130004b)
    offset = data.writeWord(offset,0x4548544e)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x41455227)
    offset = data.writeWord(offset,0x52210054)
    offset = data.writeWord(offset,0xff524f4d)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x4f544123)
    offset = data.writeWord(offset,0x50454c42)
    offset = data.writeWord(offset,0x00ff5341)
    offset = data.writeWord(offset,0x4d52452d)
    offset = data.writeWord(offset,0x00ff4e41)
    offset = data.writeWord(offset,0x5353452c)
    offset = data.writeWord(offset,0x24005245)
    offset = data.writeWord(offset,0x4e4f4d45)
    offset = data.writeWord(offset,0x000000ff)
    offset = data.writeWord(offset,0xff4c572f)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x004c572f)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x48504d21)
    offset = data.writeWord(offset,0x41425349)
    offset = data.writeWord(offset,0xff414e45)
    offset = data.writeWord(offset,0x00000000)
    offset = data.writeWord(offset,0x49594c26)
    offset = data.writeWord(offset,0x3a00474e)
    offset = data.writeWord(offset,0x49424d4f)
    offset = data.writeWord(offset,0x0000ff45)
    offset = data.writeWord(offset,0x424d4f3a)
    offset = data.writeWord(offset,0x33004549)
    offset = data.writeWord(offset,0x49444c4f)
    offset = data.writeWord(offset,0x00ff5245)
    offset = data.writeWord(offset,0x454e4f22)
    offset = data.writeWord(offset,0x4f4f2200)
    offset = data.writeWord(offset,0x4152454d)
    offset = data.writeWord(offset,0x00ff474e)
    offset = data.writeWord(offset,0x54434936)
    offset = data.writeWord(offset,0x0059524f)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x0000ff52)
    offset = data.writeWord(offset,0x00455821)
    offset = data.writeWord(offset,0x4f4d5221)
    offset = data.writeWord(offset,0x0000ff52)

    data.writeWord(0x000b5948, 0x800e0d2c)
    data.writeWord(0x000b59c0, 0x800e0d1c)
    data.writeWord(0x000b5a10, 0x800e0d0c)
    data.writeWord(0x000b5a60, 0x800e0cfc)
    data.writeWord(0x000b5a88, 0x800e0cec)
    data.writeWord(0x000b5ab0, 0x800e0cec)
    data.writeWord(0x000b5ad8, 0x800e0cdc)
    data.writeWord(0x000b5b78, 0x800e0cd0)
    data.writeWord(0x000b5bc8, 0x800e0cc8)
    data.writeWord(0x000b5bf0, 0x800e0cb8)
    data.writeWord(0x000b5c90, 0x800e0cb0)
    data.writeWord(0x000b5ce0, 0x800e0cb0)
    data.writeWord(0x000b5d30, 0x800e0ca4)
    data.writeWord(0x000b5da8, 0x800e0c94)
    data.writeWord(0x000b5e20, 0x800e0c84)
    data.writeWord(0x000b5e48, 0x800e0c74)
    data.writeWord(0x000b5e98, 0x800e0c68)
    data.writeWord(0x000b5ec0, 0x800e0c54)
    data.writeWord(0x000b5f10, 0x800e0c44)
    data.writeWord(0x000b6090, 0x800e0c38)
    data.writeWord(0x000b60b8, 0x800e0c38)
    data.writeWord(0x000b6108, 0x800e0c2c)
    data.writeWord(0x000b6130, 0x800e0c1c)
    data.writeWord(0x000b6158, 0x800e0c14)
    data.writeWord(0x000b6220, 0x800e0c14)
    data.writeWord(0x000b6310, 0x800e0c04)
    data.writeWord(0x000b6388, 0x800e0bfc)
    data.writeWord(0x000b63b0, 0x800e0bec)
    data.writeWord(0x000b63d8, 0x800e0be4)
    data.writeWord(0x000b6400, 0x800e0bd4)
    data.writeWord(0x000b6428, 0x800e0bc8)
    data.writeWord(0x000b6478, 0x800e0bb8)
    data.writeWord(0x000b64a0, 0x800e0bac)
    data.writeWord(0x000b6540, 0x800e0ba0)
    data.writeWord(0x000b6590, 0x800e0b94)
    data.writeWord(0x000b65b8, 0x800e0b94)
    data.writeWord(0x000b65e0, 0x800e0b84)
    data.writeWord(0x000b6630, 0x800e0b74)
    data.writeWord(0x000b6680, 0x800e0b68)
    data.writeWord(0x000b66d0, 0x800e0b5c)
    data.writeWord(0x000b6748, 0x800e0b50)
    data.writeWord(0x000b6798, 0x800e0b40)
    data.writeWord(0x000b6810, 0x800e0b38)
    data.writeWord(0x000b69e0, 0x800e0b28)
    data.writeWord(0x000b6a30, 0x800e0b18)
    data.writeWord(0x000b6aa8, 0x800e0b08)
    data.writeWord(0x000b6af8, 0x800e0b00)
    data.writeWord(0x000b6b20, 0x800e0af0)
    data.writeWord(0x000b6b48, 0x800e0ae8)
    data.writeWord(0x000b6b70, 0x800e0ae0)
    data.writeWord(0x000b6b98, 0x800e0ad0)
    data.writeWord(0x000b6be8, 0x800e0ac8)
    data.writeWord(0x000b6c10, 0x800e0ab8)
    data.writeWord(0x000b6c60, 0x800e0aac)
    data.writeWord(0x000b6c88, 0x800e0aa0)
    data.writeWord(0x000b6cb0, 0x800e0a94)
    data.writeWord(0x000b6cd8, 0x800e0a84)
    data.writeWord(0x000b6d28, 0x800e0a78)
    data.writeWord(0x000b6d78, 0x800e0a6c)
    data.writeWord(0x000b6da0, 0x800e0a64)
    data.writeWord(0x000b6dc8, 0x800e0a54)
    data.writeWord(0x000b6e18, 0x800e0a44)
    data.writeWord(0x000b6e68, 0x800e0a34)
    data.writeWord(0x000b6eb8, 0x800e0a24)
    data.writeWord(0x000b6ee0, 0x800e09fc)
    data.writeWord(0x000b6f08, 0x800e09fc)
    data.writeWord(0x000b6f30, 0x800e09f0)
    data.writeWord(0x000b6f80, 0x800e09e0)
    data.writeWord(0x000b6ff8, 0x800e09cc)
    data.writeWord(0x000b7020, 0x800e09c4)
    data.writeWord(0x000b7048, 0x800e0a10)
    data.writeWord(0x000b7070, 0x800e09bc)
    data.writeWord(0x000b7098, 0x800e09bc)
    data.writeWord(0x000b70c0, 0x800e09bc)
    data.writeWord(0x000b70e8, 0x800e09b0)
    data.writeWord(0x000b7110, 0x800e099c)
    data.writeWord(0x000b7138, 0x800e098c)
    data.writeWord(0x000b7160, 0x800e098c)
    data.writeWord(0x000b7188, 0x800e0980)
    data.writeWord(0x000b7308, 0x800e0978)
    data.writeWord(0x000b7380, 0x800e0968)
    data.writeWord(0x000b73d0, 0x800e095c)
    data.writeWord(0x000b7448, 0x800e0954)
    data.writeWord(0x000b7470, 0x800e094c)
    data.writeWord(0x000b7498, 0x800e0940)
    data.writeWord(0x000b74c0, 0x800e0940)
    data.writeWord(0x000b7510, 0x800e0934)
    data.writeWord(0x000b7538, 0x800e0934)
    data.writeWord(0x000b75b0, 0x800e0928)
    data.writeWord(0x000b7600, 0x800e091c)
    data.writeWord(0x000b7650, 0x800e0910)
    data.writeWord(0x000b76c8, 0x800e0910)
    data.writeWord(0x000b7740, 0x800e0904)
    data.writeWord(0x000b77b8, 0x800e08f8)
    data.writeWord(0x000b7808, 0x800e08e8)
    data.writeWord(0x000b7858, 0x800e08dc)
    data.writeWord(0x000b7880, 0x800e0b40)
    data.writeWord(0x000b78d0, 0x800e08cc)
    data.writeWord(0x000b78f8, 0x800e08bc)
    data.writeWord(0x000b7948, 0x800e08ac)
    data.writeWord(0x000b7998, 0x800e089c)
    data.writeWord(0x000b7a10, 0x800e088c)
    data.writeWord(0x000b7a60, 0x800e0878)
    data.writeWord(0x000b7ad8, 0x800e086c)
    data.writeWord(0x000b7c30, 0x800e086c)
    data.writeWord(0x000b7cd0, 0x800e086c)
    data.writeWord(0x000b7d48, 0x800e0860)
    data.writeWord(0x000b7e10, 0x800e0850)
    data.writeWord(0x000b7e88, 0x800e0844)
    data.writeWord(0x000b7ed8, 0x800e0834)
    data.writeWord(0x000b7f00, 0x800e0824)
    data.writeWord(0x000b7fa0, 0x800e0818)
    data.writeWord(0x000b8018, 0x800e080c)
    data.writeWord(0x000b8040, 0x800e0800)
    data.writeWord(0x000b8090, 0x800e07f4)
    data.writeWord(0x000b80b8, 0x800e07e8)
    data.writeWord(0x000b80e0, 0x800e07e0)
    data.writeWord(0x000b8180, 0x800e07d8)
    data.writeWord(0x000b81f8, 0x800e07d0)
    data.writeWord(0x000b8270, 0x800e07c8)
    data.writeWord(0x000b8310, 0x800e07c0)
    data.writeWord(0x000b8388, 0x800e0d2c)
    data.writeWord(0x000b83b0, 0x800e07b4)
    data.writeWord(0x000b8400, 0x800e07a0)
    data.writeWord(0x000b8580, 0x800e07a0)
    data.writeWord(0x000b85d0, 0x800e078c)
    data.writeWord(0x000b85f8, 0x800e0784)
    data.writeWord(0x000b8710, 0x800e0774)
    data.writeWord(0x000b8738, 0x800e076c)
    data.writeWord(0x000b8788, 0x800e0760)
    data.writeWord(0x000b8800, 0x800e0758)
    data.writeWord(0x000b88a0, 0x800e0748)
    data.writeWord(0x000b88f0, 0x800e073c)
    data.writeWord(0x000b8990, 0x800e0730)
    data.writeWord(0x000b8a08, 0x800e0724)
    data.writeWord(0x000b8aa8, 0x800e071c)
    data.writeWord(0x000b8ad0, 0x800e0710)
    data.writeWord(0x000b8b20, 0x800e0708)
    data.writeWord(0x000b8c38, 0x800e06f8)
    data.writeWord(0x000b8c60, 0x800e06f0)
    data.writeWord(0x000b8c88, 0x800e06f0)
    data.writeWord(0x000b8d28, 0x800e06e4)
    data.writeWord(0x000b8ed0, 0x800e06d4)
    data.writeWord(0x000b8ef8, 0x800e06d4)
    data.writeWord(0x000b8f20, 0x800e06cc)
    data.writeWord(0x000b8f70, 0x800e06b8)
    data.writeWord(0x000b91c8, 0x800e06ac)
    data.writeWord(0x000b91f0, 0x800e06a4)
    data.writeWord(0x000b9218, 0x800e0698)
    data.writeWord(0x000b92b8, 0x800e068c)
    data.writeWord(0x000b93a8, 0x800e0680)
    data.writeWord(0x000b9420, 0x800e0674)
    data.writeWord(0x000b94e8, 0x800e0668)
    data.writeWord(0x000b9628, 0x800e0658)
    data.writeWord(0x000b9650, 0x800e0650)
    data.writeWord(0x000b9848, 0x800e0648)
    data.writeWord(0x000b9910, 0x800e0648)
    data.writeWord(0x000b9960, 0x800e063c)
    data.writeWord(0x000b99d8, 0x800e0634)
    data.writeWord(0x000b9a78, 0x800e0624)
    data.writeWord(0x000b9ac8, 0x800e0610)
    data.writeWord(0x000b9be0, 0x800e0910)
    data.writeWord(0x000b9ca8, 0x800e0604)
    data.writeWord(0x000b9cf8, 0x800e05f8)
    data.writeWord(0x000b9d70, 0x800e0860)
    data.writeWord(0x000b9de8, 0x800e05e8)
    data.writeWord(0x000b9e10, 0x800e05e8)
    data.writeWord(0x000b9e88, 0x800e05d8)

    return data
  }

  function applyEnhancedWeaponPatches() {
    // console.log('Enhanced Weapon Patches')

    const data = new checked()
    let offset

    //Sword of Dawn Scaling by MottZilla
    offset = 0x3b428f8
    offset = data.writeWord(offset, 0x3c028009)
    offset = data.writeWord(offset, 0x8c427bd8)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0xa6220040)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x34020001)
    offset = data.writeWord(offset, 0x34030004)
    data.writeWord(offset, 0x03e00008)

    data.writeChar(0xb39b4, 0x0f)

    offset = 0x3b41654
    offset = data.writeWord(offset, 0x0c05f314)
    data.writeWord(offset, 0x00000000)

    offset = 0x3b4219c
    offset = data.writeWord(offset, 0x0c05f314)
    data.writeWord(offset, 0x00000000)

    // Fix Dark Shield enemy i-frames
    data.writeWord(0x03ceab34, 0x3402000a)

    // Jewel Sword Patch Hook - code and idea by eldri7ch
    data.writeWord(0x0010d2a0, 0x08026236)

    // Badelaire Patch - code by eldri7ch and idea by MottZilla
    data.writeChar(0x10d238, 0x34)

    // Yasutsuna Hitbox Fix by MottZilla
    // RIGHT HAND
    offset = 0x3bfb314
    offset = data.writeWord(offset, 0x18000024)
    offset = data.writeWord(offset, 0x00000000)

    offset = 0x3bfb3a8
    offset = data.writeWord(offset, 0x3c178007)
    offset = data.writeWord(offset, 0x36f733d8)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x8ef60000)
    offset = data.writeWord(offset, 0x8ef50004)
    offset = data.writeWord(offset, 0x96f40014)
    offset = data.writeWord(offset, 0xae360000)
    offset = data.writeWord(offset, 0xae350004)
    offset = data.writeWord(offset, 0xa6340014)
    offset = data.writeWord(offset, 0x8fbf0030)
    offset = data.writeWord(offset, 0x8fb7002c)
    offset = data.writeWord(offset, 0x1800ffd1)

    // LEFT HAND
    offset = 0x3dd57f4
    offset = data.writeWord(offset, 0x18000024)
    offset = data.writeWord(offset, 0x00000000)

    offset = 0x3dd5888
    offset = data.writeWord(offset, 0x3c178007)
    offset = data.writeWord(offset, 0x36f733d8)
    offset = data.writeWord(offset, 0x00000000)
    offset = data.writeWord(offset, 0x8ef60000)
    offset = data.writeWord(offset, 0x8ef50004)
    offset = data.writeWord(offset, 0x96f40014)
    offset = data.writeWord(offset, 0xae360000)
    offset = data.writeWord(offset, 0xae350004)
    offset = data.writeWord(offset, 0xa6340014)
    offset = data.writeWord(offset, 0x8fbf0030)
    offset = data.writeWord(offset, 0x8fb7002c)
    offset = data.writeWord(offset, 0x1800ffd1)

    return data
  }

  function applyGravityBoostPatches() {
    // console.log('Enhanced Weapon Patches')

    const data = new checked()
    
    offset = data.writeWord(0x00130940, 0x08026238)

    return data
  }

  function applyMapRevealPatches() {
    // console.log('Enhanced Weapon Patches')

    const data = new checked()
    let offset = 0x000fa948
    
    // condense the poorly optimized function for resetting things during init
    offset = data.writeWord(offset, 0x3c018004)
    offset = data.writeWord(offset, 0x34300000)
    offset = data.writeWord(offset, 0x2610cac0)
    offset = data.writeWord(offset, 0xae000000)
    offset = data.writeWord(offset, 0x34020008)
    offset = data.writeWord(offset, 0xac22cac8)
    offset = data.writeWord(offset, 0x34020001)
    offset = data.writeWord(offset, 0xac20cac4)
    offset = data.writeWord(offset, 0xac20caf8)
    offset = data.writeWord(offset, 0xac22cafc)
    // call the map function with room to spare
    offset = data.writeWord(offset, 0x0c03c8a2)
    offset = data.writeWord(offset, 0x34040000)
    offset = data.writeWord(offset, 0x00000000)

    return data
  }
  
  function applyDashSoundRandoPatches(rng) {

    const data = new checked()
    let offset = 0x0012c1dc
    let newSound

    // Choose your adventure! (Pick one of the below)
    newSound = Math.floor(rng() * Math.floor(255))

    // condense the poorly optimized function for resetting things during init
    offset = data.writeChar(offset, newSound)

    return data
  }

  // =========================================================================
  //  #region Website: Argument
  // =========================================================================

  function rgba32ToHighColor15(rgba32) {
    // SOTN uses the Playstation's 15-bit high-color palette,
    // with 5 bits for red, green, and blue and 1 bit for alpha
    // NOTE(sestren): 0x00 through 0x07 will map to 0,
    // 0x08 through 0x0f will map to 1, and so on,
    // with 0xf8 through 0xff mapping to 31
    const red = Math.floor(Number('0x' + rgba32.substring(1, 3)) / 8)
    const green = Math.floor(Number('0x' + rgba32.substring(3, 5)) / 8)
    const blue = Math.floor(Number('0x' + rgba32.substring(5, 7)) / 8)
    const alpha = Math.floor(Number('0x' + rgba32.substring(7, 9)) / 128)
    const highColor15 = (alpha << 15) + (blue << 10) + (green << 5) + red
    return highColor15
  }

  function highColor15ToRgba32(highColor15) {
    let value = highColor15
    const red = value % 32
    value = Math.floor(value / 32)
    const green = value % 32
    value = Math.floor(value / 32)
    const blue = value % 32
    value = Math.floor(value / 32)
    const alpha = value % 32
    // NOTE(sestren): 0 will map to 0x00, 1 will map to 0x08, and so on,
    // with 31 mapping to 0xf8
    const rr = (8 * red).toString(16).padStart(2, '0')
    const gg = (8 * green).toString(16).padStart(2, '0')
    const bb = (8 * blue).toString(16).padStart(2, '0')
    const aa = (alpha > 0) ? 'ff' : '7f'
    const rgba32 = '#' + rr + gg + bb + aa
    return rgba32
  }

  function applyMapColor(mapColor) {
    // Researched by MottZilla & eldri7ch. Function by eldri7ch
    // NOTE(sestren): Most of the castle map's palette are not used
    // in the vanilla game or are prevented from being used
    // Default colors are given below for illustration purposes
    const data = new checked()
    let paletteIndexes = {
      // Used for unrevealed portions of the map (i.e., transparency)
      unrevealed: { index: 0x0, defaultColor: '#0000007f' },
      // Used when exploring the map
      exploredFills:   { index: 0x1, defaultColor: '#5070f8ff' },
      exploredBorders: { index: 0xe, defaultColor: '#c0c0c0ff' },
      saveRoomFills:   { index: 0x4, defaultColor: '#f80000ff' },
      warpRoomFills:   { index: 0x5, defaultColor: '#f88000ff' },
      // Used when purchasing the Castle Map from the Shop
      revealedFills:   { index: 0x3, defaultColor: '#383860ff' },
      revealedBorders: { index: 0xd, defaultColor: '#909090ff' },
    }
    switch (mapColor) {
    case 'u': // Dark Blue
      paletteIndexes.exploredFills.color = '#000060ff'
      break
    case 'r': // Crimson
      paletteIndexes.exploredFills.color = '#801000ff'
      break
    case 'n': // Brown
      paletteIndexes.exploredFills.color = '#503000ff'
      break
    case 'g': // Dark Green
      paletteIndexes.exploredFills.color = '#004010ff'
      break
    case 'y': // Gray
      paletteIndexes.exploredFills.color   = '#688080ff'
      paletteIndexes.exploredBorders.color = '#ffffffff'
      break
    case 'p': // Purple
      paletteIndexes.exploredFills.color = '#400060ff'
      break
    case 'k': // Pink
      paletteIndexes.exploredFills.color   = '#a028e8ff'
      paletteIndexes.exploredBorders.color = '#f0a0f8ff'
      break
    case 'b': // Black
      paletteIndexes.exploredFills.color = '#000020ff'
      break
    case 'i': // Invisible
      paletteIndexes.exploredFills.color = '#0000007f'
      break
    }
    const paletteAddresses = {
      'Castle Map Color Palette (DRA)': 0x03874848,
      'Castle Map Color Palette (RIC)': 0x038c0508,
    }
    // In the switch-case above, various 'color' properties were added
    // The presence of this property is used as a signal to update a color
    // using the given RGBA32-formatted string value
    Object.values(paletteIndexes)
      .filter(function(paletteIndex) {
        return 'color' in paletteIndex
      })
      .forEach(function(paletteIndex) {
        Object.values(paletteAddresses)
          .forEach(function(paletteAddress) {
            const bytesPerColor = 0x02
            data.writeColor(
              paletteAddress + bytesPerColor * paletteIndex.index,
              paletteIndex.color,
            )
          })
      })
    return data
  }

  // Alucard Palette Randomizer - CRAZY4BLADES, palettes by eldri7ch
  function applyAlucardPalette(alColP) {
    const data = new checked()
    let colorAlucardBright = 1 //Math.floor(rng() * 2)
    let colorAlucardSet= 0
    const palettesAlucard = [
      [0x8404, 0x8c28, 0x8c4c, 0xa552, 0xb9f3, 0xcad8, 0xf39c], // Bloody Tears
      [0x9021, 0xa043, 0xb8a6, 0xc529, 0xcded, 0xcef5, 0xf39c], // Blue Danube
      [0x8042, 0x8082, 0x80c6, 0x8d2f, 0xa9d1, 0xc6d5, 0xe39b], // Swamp Thing
      [0x9063, 0x94a5, 0xa12a, 0xb9f0, 0xd674, 0xeb5b, 0xf39c], // White Knight
      [0x8c02, 0x9c04, 0xac88, 0xbd0a, 0xcdad, 0xc655, 0xcf18], // Royal Purple
      [0x9024, 0x9867, 0xa8ac, 0xbd31, 0xcdf5, 0xeabb, 0xfb1d], // Pink Passion
      [0x8841, 0x9482, 0x9502, 0x9964, 0x9e07, 0xcef5, 0xf7bd], // Mint
      [0x8000, 0x8c42, 0x98a5, 0xa0e9, 0xa96d, 0xb9f1, 0xc655], // Shadow Prince
      [0x8024, 0x8488, 0x84ad, 0xa5d3, 0xb634, 0xcb38, 0xf7bd], // Fire
      [0x9061, 0xa082, 0xb925, 0xc5e8, 0xce6c, 0xced7, 0xf7bd]  // Ice
    ]
    const palettesWolfCloth = [
      [0x8005, 0x802a, 0x8cad, 0xa4f6, 0x810d, 0xbdf8, 0x81f9,
       0xa31f, 0x82df, 0x8003, 0x8023, 0x8447, 0x94ab, 0xa112],
      [0xa465, 0xb884, 0xc8e6, 0xd58b, 0x8d21, 0xe690, 0x9a42,
       0xb6e8, 0xa360, 0x9802, 0x9423, 0xa863, 0xb908, 0xc147],
      [0x8063, 0x80c7, 0x8509, 0x954e, 0xa42a, 0xadd4, 0xc454,
       0xd55a, 0xe85a, 0x8021, 0x8042, 0x8064, 0x8886, 0xa4eb],
      [0x8c64, 0xa0e8, 0xad6b, 0xde52, 0xb4e0, 0xfb9a, 0xe5e0,
       0xfe27, 0xfea0, 0x8422, 0x8c64, 0x9484, 0xb129, 0xd1ef],
      [0xa465, 0xb447, 0xb88b, 0xd94f, 0x98c7, 0xd9d8, 0xad8e,
       0xca75, 0xbe36, 0x9802, 0x9423, 0xa445, 0xa067, 0xb0cd],
      [0x9826, 0xa46c, 0xb8f2, 0xe1d8, 0x8422, 0xfaba, 0x8844,
       0x9086, 0x90cb, 0x8c03, 0x8c24, 0x9c69, 0xb50d, 0xcd2f],
      [0x8c61, 0x9502, 0xa183, 0xae4a, 0xa427, 0xbed6, 0xc80a,
       0xcc8c, 0xec16, 0x8841, 0x8841, 0x90a2, 0x98e4, 0x9d65],
      [0x8822, 0x8c43, 0x98a5, 0xa0e9, 0x808d, 0xa96d, 0x80f9,
       0x8d9e, 0x813f, 0x8421, 0x8822, 0x8822, 0x9063, 0x9484],
      [0x8046, 0x80ab, 0x88cf, 0x99b6, 0xb231, 0xba79, 0xd2d7,
       0xf397, 0xffff, 0x8003, 0x8023, 0x8447, 0x90eb, 0xa192], // Fire
      [0xace5, 0xc525, 0xd168, 0xe68b, 0xb401, 0xff35, 0xe402,
       0xe125, 0xf509, 0xa082, 0x9c83, 0xb0e4, 0xc1a9, 0xc5e8]  // Ice
    ]
    switch (alColP){
    case 'r':
      colorAlucardSet = 0
      break
    case 'b':
      colorAlucardSet = 1
      break
    case 'g':
      colorAlucardSet = 2
      break
    case 'w':
      colorAlucardSet = 3
      break
    case 'l':
      colorAlucardSet = 4
      break
    case 'p':
      colorAlucardSet = 5
      break
    case 'm':
      colorAlucardSet = 6
      break
    case 's':
      colorAlucardSet = 7
      break
    case 'f': 
      colorAlucardSet = 8
      break
    case 'i':
      colorAlucardSet = 9
      break
    default:
      return data
    }
    
    // Cloth
    offset = 0xef952
    for (let i = 0; i < 5; i++) {
      index = i + colorAlucardBright + 1
      offset = data.writeShort(offset, palettesAlucard[colorAlucardSet][index])
    }
    // Darkest color
    offset = 0xef93e
    index = colorAlucardBright
    offset = data.writeShort(offset,palettesAlucard[colorAlucardSet][index])

    offset = 0xef9c0
    for (let i = 0; i < 4; i++) { //0-3
      offset = data.writeShort(offset, palettesWolfCloth[colorAlucardSet][i])
    }
    offset += 0x0a
    for (let i = 4; i < 9; i++) { //4-8
      offset = data.writeShort(offset, palettesWolfCloth[colorAlucardSet][i])
    }
    offset += 0x04
    for (let i = 9; i < 13; i++) { //10-13
      offset = data.writeShort(offset, palettesWolfCloth[colorAlucardSet][i])
    }
    offset += 0x0c
    offset = data.writeShort(offset, palettesWolfCloth[colorAlucardSet][13])
    return data
  }

  function applyAlucardLiner(alColL) {
    const data = new checked()
    let colorAlucardLiner = 0
    const palettesAlucardLiner = [
      [0x84ab, 0x8d2f, 0x91d6, 0x929b], // Gold Trim (Default)
      [0x8465, 0x88a8, 0x88ec, 0x9151], // Bronze Trim
      [0x94a6, 0xa54a, 0xb9ef, 0xc693], // Silver Trim
      [0x8c43, 0x98a5, 0x9cc8, 0xa54c], // Onyx Trim
      [0xa8ac, 0xad0f, 0xadb3, 0xbe16], // Coral Trim
      [0xa8e6, 0xb927, 0xc9eb, 0xd22d], // Slate
      [0x9905, 0xa94a, 0xb60b, 0xc28f]  // Jade
    ]
    const palettesWolfSkin = [
      [0x9db5, 0xbebd, 0xff9a, 0x8888, 0x98f0,
       0x90ec, 0xa990, 0xa9f6, 0x8023, 0x8049],
      [0x94eb, 0xa56e, 0xba14, 0x8445, 0x9089,
       0x8c66, 0x94a8, 0xa0eb, 0x8023, 0x8445],
      [0xc1cf, 0xded6, 0xff9a, 0x98a5, 0xb14b,
       0xa509, 0xb9ce, 0xc611, 0x8421, 0x98a5],
      [0xa52c, 0xa98a, 0x9cc7, 0x8c44, 0x98a8,
       0x9486, 0x9ce7, 0xa509, 0x8001, 0x8c44],
      [0xbdf9, 0xce7d, 0xdf7c, 0x948a, 0xb553,
       0xa10f, 0xbdd3, 0xbdf8, 0x8403, 0x904b],
      [0xc5ca, 0xe6d2, 0xef9d, 0x9863, 0xb528,
       0xa905, 0xb96b, 0xce0c, 0x8820, 0x9863], // Slate
      [0xae0a, 0xcf12, 0xef9d, 0x90a3, 0xa588,
       0x9906, 0xadaa, 0xb62c, 0x8820, 0x90a3]  // Jade
    ]
    
    switch(alColL){
    case 'z':
      colorAlucardLiner = [0]
      break
    case 'x':
      colorAlucardLiner = [1]
      break
    case 'y':
      colorAlucardLiner = [2]
      break
    case 'w':
      colorAlucardLiner = [3]
      break
    case 'v':
      colorAlucardLiner = [4]
      break
    case 's':
      colorAlucardLiner = [5]
      break
    case 'j':
      colorAlucardLiner = [6]
      break
    }
    if (colorAlucardLiner > 6) {
      colorAlucardLiner = 0
    }
    offset = 0xef940
    for (let i = 0; i < 4; i++) {
      offset = data.writeShort(
        offset,
        palettesAlucardLiner[colorAlucardLiner][i],
      )
    }
    offset = 0xef9c8
    for (let i = 0; i< 5; i++) {
      offset = data.writeShort(offset, palettesWolfSkin[colorAlucardLiner][i])
    }
    offset += 0x16
    for (let i = 5; i< 10; i++) {
      offset = data.writeShort(offset, palettesWolfSkin[colorAlucardLiner][i])
    }
    return data
  }

  // =========================================================================
  //  #region End Options Functions
  // =========================================================================

  function randomizeRelics(
    version,
    applied,
    options,
    seed,
    newNames,
    workers,
    nonce,
    url,
  ) {
    const promises = Array(workers.length)
    const running = Array(workers.length).fill(true)
    let done
    for (let i = 0; i < workers.length; i++) {
      const thread = i
      const worker = workers[i]
      loadWorker(worker, url)
      const workerId = i
      function postMessage(bootstrap) {
        const message = {
          action: constants.WORKER_ACTION.RELICS,
          nonce: nonce++
        }
        if (bootstrap) {
          Object.assign(message, {
            bootstrap: true,
            applied: applied,
            options: options,
            version: version,
            seed: seed,
            newNames: newNames,
          })
        }
        worker.postMessage(JSON.stringify(message))
      }
      promises[i] = new Promise(function(resolve, reject) {
        addEventListener.call(worker, 'message', function(result) {
          if (self) {
            result = result.data
          }
          result = JSON.parse(result)
          if (result.error && typeof(result.error) !== 'boolean') {
            const error = new Error(result.error.message)
            error.name = result.error.name
            error.stack = result.error.stack
            throw error
          } else if (done || result.done) {
            done = true
            if (result.trackByte !== undefined) {
              trackByteM = result.trackByte
            }
            resolve(result)
            running[thread] = false
            worker.postMessage(JSON.stringify({
              action: constants.WORKER_ACTION.RELICS,
              cancel: true,
            }))
          } else {
            postMessage()
          }
        })
        postMessage(true)
      })
    }
    return Promise.all(promises).then(function(results) {
      const result = results.reduce(function(candidate, result, index) {
        if (!candidate || 'error' in candidate) {
          return result
        }
        if ('error' in result || candidate.nonce < result.nonce) {
          return candidate
        }
        return result
      })
      if (result.error) {
        throw result.error
      }
      return result
    })
  }

  function randomizeItems(
    version,
    applied,
    options,
    seed,
    worker,
    nonce,
    items,
    newNames,
    url,
  ) {
    loadWorker(worker, url)
    return new Promise(function(resolve, reject) {
      addEventListener.call(worker, 'message', function(result) {
        if (self) {
          result = result.data
        }
        if (result.error) {
          reject(result.error)
        } else {
          resolve(result)
        }
      })
      worker.postMessage({
        action: constants.WORKER_ACTION.ITEMS,
        applied: applied,
        options: options,
        version: version,
        seed: seed,
        nonce: nonce,
        items: items,
        newNames: newNames,
        url: url,
      })
    })
  }

  function applyWrites(rng, options) {
    const data = new checked()
    // pull the entirety of the relics list from relics.js for reference
    const relicsForShuffle = relics
    let relicShuffleArray = []
    let hexCharShuffleArray = []
    let hexArrayShuffFlag = 0
    // build the list of relic addresses
    relicsForShuffle.forEach(function(relic) {
      // import all of the actual relic menu addresses
      // into the array for shuffling
      if (relic.relicId < 30) {
        relicShuffleArray.push(numToHex(relic.invAddress))
      }
    })
    relicShuffleArray = shuffle(rng,relicShuffleArray)                              // Shuffle that list
    if (options.writes) {
      options.writes.forEach(function(write) {
        let value
        let valueCheck
        switch (write.type) {
        case 'char':
          value = write.value
          valueCheck = String(write.value)
          if (value === 'random') {
            value = Math.floor(rng() * 0x100)
          } else if (value === 'random1') {
            // randomizes between 0 and 1
            let randomInt
            randomInt = Math.floor(rng() * 1)
            value = '0x0' + randomInt
          } else if (value === 'random3') {
            // randomizes between 0 and 3
            let randomInt
            randomInt = Math.floor(rng() * 3)
            value = '0x0' + randomInt
          } else if (value === 'random10') {
            // randomizes between 1 and 10
            let randomInt
            randomInt = Math.floor(rng() * 9) + 1
            value = numToHex(randomInt)
          } else if (value === 'random99') {
            // randomizes between 1 and 99
            let randomInt
            randomInt = Math.floor(rng() * 98) + 1
            value = numToHex(randomInt)
          } else if (valueCheck.includes('randomHexChar')) {
            // randomizes a shuffled array of digits between two hex values
            //
            // Check if the list has been shuffled already
            if (hexArrayShuffFlag == 0) {
              // establish the characters required for this to be
              // a complete command
              let formatArray = ['<','>','-']
              // check that every character required exists
              if (formatArray.every(char => value.includes(char))) {
                // pull the starting hex address for the array
                let start = Number(value.substring(14, 18))
                // pull the ending address for the array
                let finish = Number(value.substring(19, 23))
                // set the flag to never re-randomize these
                hexArrayShuffFlag = 1
                // build the array from the starting and ending addresses
                hexCharShuffleArray = Array.from({
                  length: finish - start + 1
                }, (_, a) => a + start)
                // Shuffle the hex array
                hexCharShuffleArray = shuffle(rng, hexCharShuffleArray)
              }
            }
            // must pop the number into a variable for numToHex to work
            let itemNum = hexCharShuffleArray.pop()
            // actively assign the value to be written
            value = numToHex(itemNum)
          }
          data.writeChar(write.address, value)
          break
        case 'short':
          value = write.value
          if (value === 'random') {
            value = Math.floor(rng() * 0x10000)
          } else if (value === 'randomRelic') {
            // '2690808163' translates to the address before the
            // relic hex is added
            // let relicHex
            // relicHex = Math.floor(rng() * 29) + 2690808164
            value = relicShuffleArray.pop()
          }
          data.writeShort(write.address, value)
          break
        case 'word':
          value = write.value
          if (value === 'random') {
            value = Math.floor(rng() * 0x100000000)
          }
          data.writeWord(write.address, value)
          break
        case 'long':
          value = write.value
          if (value === 'random') {
            value = Math.floor(rng() * 0x10000000000000000)
          }
          data.writeLong(write.address, value)
          break
        case 'string':
          data.writeString(write.address, write.value)
          break
        }
      })
    }
    return data
  }

  function finalizeData(
    seed,
    version,
    preset,
    tournament,
    file,
    data,
    worker,
    url,
  ) {
    loadWorker(worker, url)
    let objects
    if (file) {
      objects = [file]
    }
    return new Promise(function(resolve, reject) {
      addEventListener.call(worker, 'message', function(result) {
        if (self) {
          result = result.data
        }
        if (result.error) {
          reject(result.error)
        } else {
          resolve(result)
        }
      })
      worker.postMessage({
        action: constants.WORKER_ACTION.FINALIZE,
        seed: seed,
        version: version,
        preset: preset,
        tournament: tournament,
        file: file,
        data: data,
        url: url,
      }, objects)
    })
  }

  function workerCountFromCores(cores) {
    return Math.max(Math.floor(3 * cores / 4), 1)
  }

  function indent(level) {
    return Array(level).fill(' ').join('')
  }

  function hasNonCircularPath(node, visited) {
    if (!node.locks) {
      return true
    }
    return node.locks.some(function(lock) {
      if (lock.some(function(node) { return visited.has(node) })) {
        return false
      }
      return lock.every(function(node) {
        visited.add(node)
        const res = hasNonCircularPath(node, visited)
        visited.delete(node)
        return res
      })
    })
  }

  function minifySolution(visited) {
    return function(min, lock, index) {
      const requirements = lock.map(function(node) {
        if (node.locks) {
          visited.add(node)
          const solution = node.locks.filter(function(lock) {
            if (lock.some(function(node) { return visited.has(node) })) {
              return false
            }
            return lock.every(function(node) {
              visited.add(node)
              const res = hasNonCircularPath(node, visited)
              visited.delete(node)
              return res
            })
          }).reduce(minifySolution(visited), {
            depth: 0,
            weight: 0,
          })
          visited.delete(node)
          return {
            item: node.item,
            depth: 1 + solution.depth,
            solution: solution,
          }
        }
        return {
          item: node.item,
          depth: 1,
        }
      })
      const depth = requirements.slice().sort(function(a, b) {
        return a.depth - b.depth
      }).pop().depth
      const weight = requirements.reduce(function(weight, requirement) {
        return weight + requirement.depth
      }, 0)
      const avg = weight / requirements.length
      const solution = {
        depth: depth,
        weight: weight,
        avg: avg,
        requirements: requirements,
      }
      if (min.depth === 0
          || solution.depth < min.depth
          || (solution.depth === min.depth
              && solution.weight < min.weight)
          || (solution.depth === min.depth
              && solution.weight === min.weight
              && solution.avg < min.avg)) {
        return solution
      }
      return min
    }
  }

  function simplifySolution(node) {
    if (node.solution && node.solution.requirements) {
      return {
        item: node.item,
        solution: node.solution.requirements.map(simplifySolution)
      }
    }
    return {
      item: node.item,
    }
  }

  function collectAbilities(node, map) {
    if (map.has(node.item)) {
      return map.get(node.item)
    }
    const abilities = new Set([node.item])
    if (node.solution && node.solution.requirements) {
      node.solution.requirements.forEach(function(node) {
        abilities.add(node.item)
        Array.from(collectAbilities(node, map)).forEach(function(ability) {
          abilities.add(ability)
        })
      })
    }
    map.set(node.item, abilities)
    return abilities
  }

  function pruneSubsets(node, map) {
    map = map || new Map()
    if (node.solution && node.solution.requirements) {
      const nodes = node.solution.requirements
      nodes.sort(function(a, b) {
        return b.depth - a.depth
      })
      const abilities = new Set()
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i]
        pruneSubsets(node, map)
        Array.from(collectAbilities(node, map)).forEach(function(ability) {
          abilities.add(ability)
        })
        for (let j = i + 1; j < nodes.length; j++) {
          const curr = nodes[j]
          const requirements = Array.from(collectAbilities(curr, map))
          if (requirements.every(function(ability) {
            return abilities.has(ability)
          })) {
            nodes.splice(j--, 1)
          }
        }
      }
    }
  }

  function collapseSolution(node) {
    const items = []
    let curr = node
    while (curr.solution && curr.solution.length === 1) {
      items.push(curr.item)
      curr = curr.solution[0]
    }
    items.push(curr.item)
    if (curr.solution) {
      return {
        items: items,
        solution: curr.solution.map(collapseSolution)
      }
    }
    return {
      items: items,
    }
  }

  function renderNode(indentLevel, sub, relics, newNames, thrustSword, node) {
    const lines = []
    const names = node.items.map(function(ability) {
      const relic = relics.filter(function(relic) {
        return relic.ability === ability
      })[0]
      let relicName = relic.name
      let itemId
      if (relic.itemId) {
        itemId = relic.itemId
      } else if (ability === constants.RELIC.THRUST_SWORD) {
        itemId = thrustSword.id
      }
      if (itemId) {
        let item
        item = newNames.filter(function(item) {
          return item.id === itemId
        }).pop() || itemFromTileId(items, itemId + constants.tileIdOffset)
        if (item) {
          relicName = item.name
        }
      }
      return relicName
    })
    lines.push(
      indent(indentLevel)
        + (sub ? '^ ' : '')
        + names.join(' < ')
    )
    if (node.solution) {
      if (sub) {
        indentLevel += 2
      }
      indentLevel += names.slice(0, -1).concat(['']).join('   ').length
      const nodes = node.solution.map(renderNode.bind(
        null,
        indentLevel,
        true,
        relics,
        newNames,
        thrustSword,
      ))
      Array.prototype.push.apply(lines, nodes.reduce(function(lines, node) {
        Array.prototype.push.apply(lines, node)
        return lines
      }, []))
    }
    return lines
  }

  function renderSolutions(solutions, relics, newNames, thrustSword) {
    const minified = solutions.reduce(minifySolution(new WeakSet()), {
      depth: 0,
      weight: 0,
    })
    minified.requirements.forEach(function(node) {
      pruneSubsets(node)
    })
    const simplified = minified.requirements.map(simplifySolution)
    const collapsed = simplified.map(collapseSolution)
    const render = renderNode.bind(
      null,
      0,
      false,
      relics,
      newNames,
      thrustSword,
    )
    return collapsed.map(render).reduce(function(lines, node) {
      Array.prototype.push.apply(lines, node)
      return lines
    }, [])
  }

  const exports = {
    sha256: sha256,
    assert: assert,
    shopItemType: shopItemType,
    shopTileFilter: shopTileFilter,
    dropTileFilter: dropTileFilter,
    rewardTileFilter: rewardTileFilter,
    candleTileFilter: candleTileFilter,
    tankTileFilter: tankTileFilter,
    mapTileFilter: mapTileFilter,
    nonProgressionFilter: nonProgressionFilter,
    tilesFilter: tilesFilter,
    itemTileFilter: itemTileFilter,
    tileIdOffsetFilter: tileIdOffsetFilter,
    itemFromName: itemFromName,
    itemFromTileId: itemFromTileId,
    itemSlots: itemSlots,
    tileValue: tileValue,
    getRooms: getRooms,
    tileData: tileData,
    replaceBossRelicWithItem: replaceBossRelicWithItem,
    entityData: entityData,
    romOffset: romOffset,
    bufToHex: bufToHex,
    numToHex: numToHex,
    checked: checked,
    presetFromName: presetFromName,
    optionsFromString: optionsFromString,
    optionsToString: optionsToString,
    optionsFromUrl: optionsFromUrl,
    optionsToUrl: optionsToUrl,
    toGameString: toGameString,
    setSeedText: setSeedText,
    saltSeed: saltSeed,
    restoreFile: restoreFile,
    formatObject: formatObject,
    formatInfo: formatInfo,
    newInfo: newInfo,
    mergeInfo: mergeInfo,
    sanitizeResult: sanitizeResult,
    shuffled: shuffled,
    isItem: isItem,
    isRelic: isRelic,
    isCandle: isCandle,
    isContainer: isContainer,
    containedItem: containedItem,
    relicFromName: relicFromName,
    relicFromAbility: relicFromAbility,
    enemyFromIdString: enemyFromIdString,
    Preset: Preset,
    PresetBuilder: PresetBuilder,
    applyTournamentModePatches: applyTournamentModePatches,
    trackByteM: trackByteM,
    randoFuncMaster: randoFuncMaster,
    applyTrackingByte: applyTrackingByte,
    applyMagicMaxPatches: applyMagicMaxPatches,
    applyAntiFreezePatches: applyAntiFreezePatches,
    applyMyPursePatches: applyMyPursePatches,
    applyiwsPatches: applyiwsPatches,
    applyfastwarpPatches: applyfastwarpPatches,
    applynoprologuePatches: applynoprologuePatches,
    applyunlockedPatches: applyunlockedPatches,
    applysurprisePatches: applysurprisePatches,
    applyenemyStatRandoPatches: applyenemyStatRandoPatches,
    applyElemChaosPatches: applyElemChaosPatches,
    applyShopPriceRandoPatches: applyShopPriceRandoPatches,
    applyStartRoomRandoPatches: applyStartRoomRandoPatches,
    applyBountyHunterTargets: applyBountyHunterTargets,
    applyDominoPatches: applyDominoPatches,
    applyRLBCPatches: applyRLBCPatches,
    applyResistToImmunePotionsPatches: applyResistToImmunePotionsPatches,
    applyLibraryShortcutPatches: applyLibraryShortcutPatches,
    applySingleHitGearPatches: applySingleHitGearPatches,
    applyReverseCastleTeleporterRandoPatches: applyReverseCastleTeleporterRandoPatches,
    applyZeroDollarRelicPatches: applyZeroDollarRelicPatches,
    applyOpenClockStatuepatches: applyOpenClockStatuepatches,
    applySpikeRoomRandoPatches: applySpikeRoomRandoPatches,
    applyLycanModePatches: applyLycanModePatches,
    applyStartStatRandoPatches: applyStartStatRandoPatches,
    applyEasyModePatches: applyEasyModePatches,
    applyFourBeastsPatches: applyFourBeastsPatches,
    applyForbiddenRouteShortcutPatches: applyForbiddenRouteShortcutPatches,
    applyMuramasaMaxPatches: applyMuramasaMaxPatches,
    applyEntranceTrapDoorPatches: applyEntranceTrapDoorPatches,
    applyBetterCrossPatches: applyBetterCrossPatches,
    applyMapColor: applyMapColor,
    applyNewGoals: applyNewGoals,
    applyAlucardPalette: applyAlucardPalette,
    applySplashText: applySplashText,
    applyListOfNames: applyListOfNames,
    applyLevelOneModePatches: applyLevelOneModePatches,
    applyInstantDeathModePatches: applyInstantDeathModePatches,
    applyWarlockModePatches: applyWarlockModePatches,
    applyNimbleLiteModePatches: applyNimbleLiteModePatches,
    applyCornucopiaModePatches: applyCornucopiaModePatches,
    applyRainbowMantlePatches: applyRainbowMantlePatches,
    applyEnhancedWeaponPatches: applyEnhancedWeaponPatches,
    applyGravityBoostPatches: applyGravityBoostPatches,
    applyMapRevealPatches: applyMapRevealPatches,
    applyDashSoundRandoPatches: applyDashSoundRandoPatches,
    applyAlucardLiner: applyAlucardLiner,
    randomizeRelics: randomizeRelics,
    randomizeItems: randomizeItems,
    applyWrites: applyWrites,
    finalizeData: finalizeData,
    hasNonCircularPath: hasNonCircularPath,
    renderSolutions: renderSolutions,
    workerCountFromCores: workerCountFromCores,
    rgba32ToHighColor15: rgba32ToHighColor15,
    highColor15ToRgba32: highColor15ToRgba32,
  }
  if (self) {
    self.sotnRando = Object.assign(self.sotnRando || {}, {
      util: exports,
    })
  } else {
    module.exports = exports
  }
})(typeof(self) !== 'undefined' ? self : null)
