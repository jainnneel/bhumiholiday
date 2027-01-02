import { correctAirport } from './flightUtils'

/**
 * Cities in India with flights: city, airport code, latitude, longitude. Good to about 10 km, which is
 * enough to tell which city is nearest. The position never leaves the browser.
 */
export const CITIES = [
  ['Agartala', 'IXA', 23.89, 91.24], ['Agra', 'AGR', 27.16, 77.96], ['Ahmedabad', 'AMD', 23.07, 72.63], ['Aizawl', 'AJL', 23.84, 92.62],
  ['Amritsar', 'ATQ', 31.71, 74.80], ['Aurangabad', 'IXU', 19.86, 75.40], ['Ayodhya', 'AYJ', 26.75, 82.15], ['Bagdogra', 'IXB', 26.68, 88.33],
  ['Bareilly', 'BEK', 28.42, 79.45], ['Belagavi', 'IXG', 15.86, 74.62], ['Bengaluru', 'BLR', 13.20, 77.71], ['Bhavnagar', 'BHU', 21.75, 72.19],
  ['Bhopal', 'BHO', 23.29, 77.34], ['Bhubaneswar', 'BBI', 20.24, 85.82], ['Bhuj', 'BHJ', 23.29, 69.67], ['Bikaner', 'BKB', 28.07, 73.21],
  ['Chandigarh', 'IXC', 30.67, 76.79], ['Chennai', 'MAA', 12.99, 80.17], ['Coimbatore', 'CJB', 11.03, 77.04], ['Darbhanga', 'DBR', 26.19, 85.92],
  ['Dehradun', 'DED', 30.19, 78.18], ['Deoghar', 'DGH', 24.44, 86.71], ['Dharamshala', 'DHM', 32.17, 76.26], ['Dibrugarh', 'DIB', 27.48, 95.02],
  ['Dimapur', 'DMU', 25.88, 93.77], ['Diu', 'DIU', 20.71, 70.92], ['Gangtok', 'PYG', 27.23, 88.59], ['Gaya', 'GAY', 24.74, 84.95],
  ['Goa', 'GOI', 15.38, 73.83], ['Gorakhpur', 'GOP', 26.74, 83.45], ['Guwahati', 'GAU', 26.11, 91.59], ['Gwalior', 'GWL', 26.29, 78.23],
  ['Hubli', 'HBX', 15.36, 75.08], ['Hyderabad', 'HYD', 17.24, 78.43], ['Imphal', 'IMF', 24.76, 93.90], ['Indore', 'IDR', 22.72, 75.80],
  ['Itanagar', 'HGI', 26.97, 93.64], ['Jabalpur', 'JLR', 23.18, 80.05], ['Jaipur', 'JAI', 26.82, 75.81], ['Jaisalmer', 'JSA', 26.89, 70.86],
  ['Jalgaon', 'JLG', 20.96, 75.63], ['Jammu', 'IXJ', 32.69, 74.84], ['Jamnagar', 'JGA', 22.47, 70.01], ['Jharsuguda', 'JRG', 21.91, 84.05],
  ['Jodhpur', 'JDH', 26.25, 73.05], ['Jorhat', 'JRH', 26.73, 94.18], ['Kandla', 'IXY', 23.11, 70.10], ['Kannur', 'CNN', 11.92, 75.55],
  ['Kanpur', 'KNU', 26.40, 80.41], ['Keshod', 'IXK', 21.32, 70.27], ['Khajuraho', 'HJR', 24.82, 79.92], ['Kochi', 'COK', 10.15, 76.40],
  ['Kolhapur', 'KLH', 16.66, 74.29], ['Kolkata', 'CCU', 22.65, 88.45], ['Kozhikode', 'CCJ', 11.14, 75.95], ['Kullu', 'KUU', 31.88, 77.15],
  ['Leh', 'IXL', 34.14, 77.55], ['Lucknow', 'LKO', 26.76, 80.88], ['Madurai', 'IXM', 9.83, 78.09], ['Mangalore', 'IXE', 12.96, 74.89],
  ['Mumbai', 'BOM', 19.09, 72.87], ['Mysore', 'MYQ', 12.23, 76.66], ['Nagpur', 'NAG', 21.09, 79.05], ['Nanded', 'NDC', 19.18, 77.32],
  ['Nashik', 'ISK', 20.12, 73.91], ['New Delhi', 'DEL', 28.57, 77.10], ['Pantnagar', 'PGH', 29.03, 79.47], ['Patna', 'PAT', 25.59, 85.09],
  ['Pondicherry', 'PNY', 11.97, 79.81], ['Porbandar', 'PBD', 21.65, 69.66], ['Port Blair', 'IXZ', 11.64, 92.73], ['Prayagraj', 'IXD', 25.44, 81.73],
  ['Pune', 'PNQ', 18.58, 73.92], ['Raipur', 'RPR', 21.18, 81.74], ['Rajahmundry', 'RJA', 17.11, 81.82], ['Rajkot', 'HSR', 22.38, 71.03],
  ['Ranchi', 'IXR', 23.31, 85.32], ['Salem', 'SXV', 11.78, 78.07], ['Shillong', 'SHL', 25.70, 91.98], ['Shimla', 'SLV', 31.08, 77.07],
  ['Shirdi', 'SAG', 19.69, 74.38], ['Silchar', 'IXS', 24.91, 92.98], ['Srinagar', 'SXR', 33.99, 74.77], ['Surat', 'STV', 21.11, 72.74],
  ['Tezpur', 'TEZ', 26.71, 92.78], ['Tirupati', 'TIR', 13.63, 79.54], ['Trichy', 'TRZ', 10.77, 78.71], ['Trivandrum', 'TRV', 8.48, 76.92],
  ['Tuticorin', 'TCR', 8.72, 78.03], ['Udaipur', 'UDR', 24.62, 73.90], ['Vadodara', 'BDQ', 22.34, 73.23], ['Varanasi', 'VNS', 25.45, 82.86],
  ['Vijayawada', 'VGA', 16.53, 80.80], ['Visakhapatnam', 'VTZ', 17.72, 83.22],
]

/** Farther from every city than this, the nearest one would be a wrong guess: the visitor is abroad or at sea. */
const TOO_FAR_KM = 250

const radians = (degrees) => (degrees * Math.PI) / 180

/** Kilometres between two places, over the surface of the earth. */
export function distanceKm(latA, lngA, latB, lngB) {
  const a = Math.sin(radians(latB - latA) / 2) ** 2
    + Math.cos(radians(latA)) * Math.cos(radians(latB)) * Math.sin(radians(lngB - lngA) / 2) ** 2
  return 12_742 * Math.asin(Math.sqrt(a))
}

/** The nearest city as an airport label, such as "Surat, IN - Surat Airport (STV)". Null outside India. */
export function nearestCity(latitude, longitude) {
  const [nearest] = CITIES
    .map(([city, code, lat, lng]) => ({ city, code, km: distanceKm(latitude, longitude, lat, lng) }))
    .sort((a, b) => a.km - b.km)
  return nearest.km <= TOO_FAR_KM ? correctAirport(`${nearest.city}, IN - ${nearest.city} Airport (${nearest.code})`) : null
}
