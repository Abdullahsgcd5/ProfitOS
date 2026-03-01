import converter from 'number-to-words';

const formatCurrencyWords = (amount, currencySymbol) => {
    if (amount === undefined || amount === null) return '';
    const numStr = Number(amount).toFixed(2);
    const [intPart, decPart] = numStr.split('.');

    const intNum = parseInt(intPart, 10);
    const decNum = parseInt(decPart, 10);

    const formatWords = (num) => {
        if (num === 0) return 'Zero';
        let words = converter.toWords(num);
        words = words.replace(/,/g, '');
        words = words.replace(/-/g, ' ');
        return words.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    let mainCurrency = 'Rupees';
    let subCurrency = 'Paisa';

    const sym = currencySymbol ? currencySymbol.trim() : '';
    if (sym === '$' || sym === 'USD') { mainCurrency = 'Dollars'; subCurrency = 'Cents'; }
    else if (sym === '€' || sym === 'EUR') { mainCurrency = 'Euros'; subCurrency = 'Cents'; }
    else if (sym === '£' || sym === 'GBP') { mainCurrency = 'Pounds'; subCurrency = 'Pence'; }

    let result = '';

    if (intNum > 0) {
        result += `${formatWords(intNum)} ${mainCurrency}`;
    } else if (intNum === 0 && decNum === 0) {
        return `Zero ${mainCurrency} only`;
    }

    if (decNum > 0) {
        if (result) result += ' and ';
        result += `${formatWords(decNum)} ${subCurrency}`;
    }

    return result + ' only';
};

console.log(formatCurrencyWords(85475.52, 'Rs'));
