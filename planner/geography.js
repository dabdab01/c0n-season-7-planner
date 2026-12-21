// Season VII public map, west to east. Source: https://wiki.lastwar.com/tools/s7-map/data.json?v=20261202-2
const geography = {
  "rows": [
    "S1 S1 S1 S1 S1 S1 S1 S1 S1 S1 S1 S1 S1",
    "M1 T1 C1 C1 C1 C1 C1 C1 C1 C1 T1 X0",
    "S1 S2 S2 S2 S2 S2 S2 S2 S2 S2 S2 S2 S1",
    "T1 M1 T2 C2 C2 C2 C2 C2 C2 T2 X0 T1",
    "S1 S2 S3 S3 S3 S3 S3 S3 S3 S3 S3 S2 S1",
    "C1 T2 M2 T4 C3 C3 C3 C3 T3 T5 T2 C1",
    "S1 S2 S3 S4 S4 S4 S4 S4 S4 S4 S3 S2 S1",
    "C1 C2 T4 M3 C4 C4 C4 C4 T6 T3 C2 C1",
    "S1 S2 S3 S4 S5 S5 S5 S5 S5 S4 S3 S2 S1",
    "C1 C2 C3 C4 M4 C5 C5 T7 C4 C3 C2 C1",
    "S1 S2 S3 S4 S5 S6 S6 S6 S5 S4 S3 S2 S1",
    "C1 C2 C3 C4 C5 C6 C6 C5 C4 C3 C2 C1",
    "S1 S2 S3 S4 S5 S6 P7 S6 S5 S4 S3 S2 S1",
    "C1 C2 C3 C4 C5 C6 C6 C5 C4 C3 C2 C1",
    "S1 S2 S3 S4 S5 S6 S6 S6 S5 S4 S3 S2 S1",
    "C1 C2 C3 C4 T7 C5 C5 M4 C4 C3 C2 C1",
    "S1 S2 S3 S4 S5 S5 S5 S5 S5 S4 S3 S2 S1",
    "C1 C2 T3 T6 C4 C4 C4 C4 M3 T4 C2 C1",
    "S1 S2 S3 S4 S4 S4 S4 S4 S4 S4 S3 S2 S1",
    "C1 T2 T5 T3 C3 C3 C3 C3 T4 M2 T2 C1",
    "S1 S2 S3 S3 S3 S3 S3 S3 S3 S3 S3 S2 S1",
    "T1 X0 T2 C2 C2 C2 C2 C2 C2 T2 M1 T1",
    "S1 S2 S2 S2 S2 S2 S2 S2 S2 S2 S2 S2 S1",
    "X0 T1 C1 C1 C1 C1 C1 C1 C1 C1 T1 M1",
    "S1 S1 S1 S1 S1 S1 S1 S1 S1 S1 S1 S1 S1"
  ],
  "sets": {
    "west": [
      ["28-48","26-46","28-44","26-42","28-40","26-38","28-36","26-34","28-32","26-30","28-28","26-26"],
      ["20-48","22-46","20-44","22-42","20-40","22-38","20-36","22-34","20-32","22-30","20-28","22-26"]
    ],
    "westBackup": [
      ["32-48","30-46","32-44","30-42","32-40","30-38","32-36","30-34","28-32","26-30","28-28","26-26"],
      ["16-48","18-46","16-44","18-42","16-40","18-38","16-36","18-34","20-32","22-30","20-28","22-26"]
    ],
    "north": [
      [
        "0-28",
        "2-26",
        "4-28",
        "6-26",
        "8-28",
        "10-26",
        "12-28",
        "14-26",
        "16-28",
        "18-26",
        "20-28",
        "22-26"
      ],
      [
        "0-20",
        "2-22",
        "4-20",
        "6-22",
        "8-20",
        "10-22",
        "12-20",
        "14-22",
        "16-20",
        "18-22",
        "20-20",
        "22-22"
      ]
    ],
    "south": [
      [
        "48-28",
        "46-26",
        "44-28",
        "42-26",
        "40-28",
        "38-26",
        "36-28",
        "34-26",
        "32-28",
        "30-26",
        "28-28",
        "26-26"
      ],
      [
        "48-20",
        "46-22",
        "44-20",
        "42-22",
        "40-20",
        "38-22",
        "36-20",
        "34-22",
        "32-20",
        "30-22",
        "28-20",
        "26-22"
      ]
    ]
  },
  "temples": [
    "Starlit Temple",
    "Sandworm Temple",
    "Tempest Temple",
    "Fountain Temple",
    "Lightning Temple",
    "Inferno Temple",
    "Moonlight Temple"
  ]
};
if (typeof module !== "undefined") module.exports = geography;
