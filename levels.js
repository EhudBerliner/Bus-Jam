// =============================================
//   BUS JAM - LEVELS DATA
//   All levels defined with vehicles, passengers, obstacles
// =============================================

const VEHICLE_TYPES = {
  car:     { size: 2, capacity: 4,  emoji: '🚗' },
  minivan: { size: 3, capacity: 6,  emoji: '🚐' },
  bus:     { size: 4, capacity: 10, emoji: '🚌' },
};

const COLORS = ['red','teal','yellow','green','pink','purple','orange','blue'];
const COLOR_MAP = {
  red:    '#FF6B6B',
  teal:   '#4ECDC4',
  yellow: '#FFE66D',
  green:  '#A8E6CF',
  pink:   '#FF8B94',
  purple: '#C77DFF',
  orange: '#FF9A3C',
  blue:   '#74B9FF',
};

// ---- LEVEL DEFINITIONS ----
// direction: 'right','left','up','down' (exit direction from front of vehicle)
// x, y: top-left cell of vehicle (0-indexed)
// orientation: 'h' horizontal, 'v' vertical

const LEVELS = [
  // ===== LEVEL 1 - Tutorial =====
  {
    id: 1,
    name: 'שיעור ראשון',
    dockSize: 4,
    passengers: [
      'red','red','red','red',
      'teal','teal','teal','teal',
      'yellow','yellow','yellow','yellow',
      'yellow','yellow'
    ],
    vehicles: [
      { id:1, type:'car',  color:'red',    x:1, y:1, orientation:'h', direction:'right' },
      { id:2, type:'car',  color:'teal',   x:1, y:4, orientation:'h', direction:'right' },
      { id:3, type:'car',  color:'yellow', x:1, y:7, orientation:'h', direction:'right' },
      { id:4, type:'car',  color:'yellow', x:6, y:3, orientation:'h', direction:'right' },
    ],
    obstacles: []
  },

  // ===== LEVEL 2 =====
  {
    id: 2,
    name: 'מורכב יותר',
    dockSize: 4,
    passengers: [
      'red','teal','red','teal','yellow','yellow',
      'green','green','red','red','teal','teal'
    ],
    vehicles: [
      { id:1, type:'car',    color:'red',    x:0, y:2,  orientation:'h', direction:'right' },
      { id:2, type:'car',    color:'teal',   x:5, y:1,  orientation:'h', direction:'right' },
      { id:3, type:'minivan',color:'yellow', x:0, y:5,  orientation:'h', direction:'right' },
      { id:4, type:'car',    color:'green',  x:7, y:6,  orientation:'v', direction:'down'  },
      { id:5, type:'car',    color:'red',    x:3, y:9,  orientation:'h', direction:'right' },
      { id:6, type:'car',    color:'teal',   x:8, y:3,  orientation:'v', direction:'down'  },
    ],
    obstacles: [ {x:4,y:4},{x:5,y:4},{x:6,y:7} ]
  },

  // ===== LEVEL 3 =====
  {
    id: 3,
    name: 'פקק אמיתי',
    dockSize: 4,
    passengers: [
      'pink','pink','orange','orange','blue','blue',
      'red','red','teal','teal','green','green',
      'pink','pink','orange','orange'
    ],
    vehicles: [
      { id:1, type:'car',    color:'pink',   x:0, y:0,  orientation:'h', direction:'right' },
      { id:2, type:'car',    color:'orange', x:5, y:0,  orientation:'h', direction:'right' },
      { id:3, type:'car',    color:'blue',   x:9, y:0,  orientation:'v', direction:'down'  },
      { id:4, type:'car',    color:'red',    x:0, y:4,  orientation:'h', direction:'right' },
      { id:5, type:'minivan',color:'teal',   x:4, y:3,  orientation:'h', direction:'right' },
      { id:6, type:'car',    color:'green',  x:0, y:8,  orientation:'h', direction:'right' },
      { id:7, type:'car',    color:'pink',   x:9, y:5,  orientation:'v', direction:'down'  },
      { id:8, type:'car',    color:'orange', x:3, y:8,  orientation:'h', direction:'right' },
    ],
    obstacles: [ {x:2,y:2},{x:7,y:2},{x:5,y:6},{x:2,y:10},{x:8,y:10} ]
  },

  // ===== LEVEL 4 =====
  {
    id: 4,
    name: 'אוטובוסים בדרך',
    dockSize: 5,
    passengers: [
      'red','red','red','red','red','red','red','red','red','red',
      'yellow','yellow','yellow','yellow','yellow','yellow',
      'teal','teal','teal','teal'
    ],
    vehicles: [
      { id:1, type:'bus',    color:'red',    x:0, y:0,  orientation:'h', direction:'right' },
      { id:2, type:'bus',    color:'yellow', x:0, y:5,  orientation:'h', direction:'right' },
      { id:3, type:'minivan',color:'teal',   x:0, y:9,  orientation:'h', direction:'right' },
      { id:4, type:'car',    color:'red',    x:7, y:2,  orientation:'v', direction:'down'  },
      { id:5, type:'car',    color:'yellow', x:8, y:7,  orientation:'v', direction:'down'  },
    ],
    obstacles: [ {x:4,y:3},{x:4,y:4},{x:9,y:0},{x:9,y:1},{x:11,y:6},{x:11,y:7} ]
  },

  // ===== LEVEL 5 =====
  {
    id: 5,
    name: 'מנהל תנועה',
    dockSize: 5,
    passengers: [
      'purple','purple','blue','blue','orange','orange',
      'pink','pink','green','green','red','red',
      'purple','blue','orange','pink'
    ],
    vehicles: [
      { id:1, type:'car',    color:'purple', x:0, y:0,  orientation:'h', direction:'right' },
      { id:2, type:'car',    color:'blue',   x:9, y:0,  orientation:'v', direction:'down'  },
      { id:3, type:'car',    color:'orange', x:5, y:2,  orientation:'h', direction:'right' },
      { id:4, type:'car',    color:'pink',   x:0, y:5,  orientation:'v', direction:'down'  },
      { id:5, type:'minivan',color:'green',  x:3, y:6,  orientation:'h', direction:'right' },
      { id:6, type:'car',    color:'red',    x:7, y:7,  orientation:'v', direction:'down'  },
      { id:7, type:'car',    color:'purple', x:2, y:10, orientation:'h', direction:'right' },
      { id:8, type:'car',    color:'blue',   x:8, y:10, orientation:'h', direction:'right' },
      { id:9, type:'car',    color:'orange', x:0, y:8,  orientation:'h', direction:'right' },
      { id:10,type:'car',    color:'pink',   x:6, y:4,  orientation:'h', direction:'right' },
    ],
    obstacles: [ {x:3,y:3},{x:4,y:3},{x:8,y:5},{x:1,y:7},{x:5,y:9},{x:10,y:9} ]
  },

  // ===== LEVEL 6 =====
  {
    id: 6,
    name: 'בלגן בחניון',
    dockSize: 4,
    passengers: [
      'red','yellow','red','yellow','teal','teal',
      'green','blue','green','blue','pink','pink',
      'red','yellow','teal','green','blue','pink'
    ],
    vehicles: [
      { id:1,  type:'car',    color:'red',    x:0, y:1,  orientation:'h', direction:'right' },
      { id:2,  type:'car',    color:'yellow', x:3, y:0,  orientation:'v', direction:'down'  },
      { id:3,  type:'car',    color:'teal',   x:8, y:0,  orientation:'h', direction:'right' },
      { id:4,  type:'car',    color:'green',  x:0, y:4,  orientation:'v', direction:'down'  },
      { id:5,  type:'minivan',color:'blue',   x:4, y:3,  orientation:'h', direction:'right' },
      { id:6,  type:'car',    color:'pink',   x:9, y:3,  orientation:'v', direction:'down'  },
      { id:7,  type:'car',    color:'red',    x:1, y:7,  orientation:'h', direction:'right' },
      { id:8,  type:'car',    color:'yellow', x:5, y:7,  orientation:'h', direction:'right' },
      { id:9,  type:'car',    color:'teal',   x:0, y:10, orientation:'h', direction:'right' },
      { id:10, type:'car',    color:'green',  x:7, y:9,  orientation:'v', direction:'down'  },
      { id:11, type:'car',    color:'blue',   x:9, y:8,  orientation:'h', direction:'right' },
      { id:12, type:'car',    color:'pink',   x:3, y:10, orientation:'h', direction:'right' },
    ],
    obstacles: [ {x:2,y:2},{x:6,y:2},{x:7,y:5},{x:2,y:6},{x:4,y:8},{x:5,y:11},{x:10,y:6},{x:8,y:11} ]
  },

  // ===== LEVEL 7 =====
  {
    id: 7,
    name: 'סוף הדרך',
    dockSize: 5,
    passengers: [
      'red','red','red','red','blue','blue','blue','blue',
      'yellow','yellow','yellow','yellow','orange','orange',
      'purple','purple','purple','purple','purple','purple',
      'teal','teal','teal','teal','teal','teal'
    ],
    vehicles: [
      { id:1,  type:'bus',    color:'red',    x:0, y:0,  orientation:'h', direction:'right' },
      { id:2,  type:'bus',    color:'blue',   x:0, y:2,  orientation:'h', direction:'right' },
      { id:3,  type:'minivan',color:'yellow', x:0, y:4,  orientation:'h', direction:'right' },
      { id:4,  type:'car',    color:'orange', x:0, y:6,  orientation:'h', direction:'right' },
      { id:5,  type:'bus',    color:'purple', x:0, y:8,  orientation:'h', direction:'right' },
      { id:6,  type:'bus',    color:'teal',   x:0, y:10, orientation:'h', direction:'right' },
      { id:7,  type:'car',    color:'red',    x:8, y:1,  orientation:'v', direction:'down'  },
      { id:8,  type:'car',    color:'blue',   x:9, y:3,  orientation:'v', direction:'down'  },
      { id:9,  type:'car',    color:'purple', x:10,y:0,  orientation:'v', direction:'down'  },
      { id:10, type:'car',    color:'teal',   x:11,y:5,  orientation:'v', direction:'down'  },
    ],
    obstacles: [
      {x:5,y:1},{x:6,y:1},{x:7,y:3},{x:5,y:5},{x:6,y:7},
      {x:7,y:9},{x:5,y:11},{x:10,y:4},{x:10,y:6},{x:10,y:8}
    ]
  }
];

// Utility: get level by id
function getLevelById(id) {
  return LEVELS.find(l => l.id === id) || LEVELS[0];
}
