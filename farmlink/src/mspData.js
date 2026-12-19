// Official Minimum Support Price (MSP), rupees per quintal (100 kg), by marketing season.
// Source: Department of Agriculture and Farmers Welfare, "MSP Statement" (as on 12.12.2025)
// https://desagri.gov.in/wp-content/uploads/2025/12/MSP-Statement_English_As-on-12.12.2025.pdf
// Paddy and soybean seasons are Kharif (KMS); wheat and gram are Rabi (RMS).
export const mspSeasons = ['2022-23', '2023-24', '2024-25', '2025-26'];

export const mspData = [
  { slug: 'wheat', name: 'Wheat', values: [2015, 2125, 2275, 2425] },
  { slug: 'rice', name: 'Rice', note: 'paddy', values: [2040, 2183, 2300, 2369] },
  { slug: 'soybean', name: 'Soybean', values: [4300, 4600, 4892, 5328] },
  { slug: 'chickpea', name: 'Chickpea', values: [5230, 5335, 5440, 5650] },
];
