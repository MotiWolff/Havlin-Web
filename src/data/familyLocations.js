// Where each part of the family lives — drives the map on /map.
//
// Each entry pins one household on the map:
//   familyId     – id from familyData.js ('grandparents' for סבא וסבתא)
//   subParents   – optional: the exact `parents` text of a grandchild family
//                  in familyData.js, to pin that household separately
//   city/country – shown in Hebrew on the map
//   lat/lng      – coordinates (right-click a spot in Google Maps to copy them)
//   note         – optional extra line, e.g. a shlichus or institution
//
// Families without an entry appear under "not yet on the map".

export const familyLocations = [
  {
    familyId: 'grandparents',
    city: 'ירושלים',
    country: 'ישראל',
    lat: 31.7683,
    lng: 35.2137,
    note: 'מכון היכל מנחם',
  },
  {
    familyId: 'havlin-shmulik',
    city: 'ברמן',
    country: 'גרמניה',
    lat: 53.0793,
    lng: 8.8017,
  },
];
