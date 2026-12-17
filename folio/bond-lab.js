export function priceBond({ par, coupon, yieldRate, years }) {
  if (!(Number.isFinite(par) && par >= 0.01 && par <= 100_000_000 &&
      Number.isFinite(coupon) && coupon >= 0 && coupon <= 50 &&
      Number.isFinite(yieldRate) && yieldRate >= 0 && yieldRate <= 50 &&
      Number.isInteger(years) && years >= 1 && years <= 50)) {
    throw new RangeError('Enter a valid face value, coupon, yield and whole number of years.');
  }

  const annualCoupon = par * coupon / 100;
  const discountBase = 1 + yieldRate / 100;
  const rows = Array.from({ length: years }, (_, index) => {
    const year = index + 1;
    const principal = year === years ? par : 0;
    return { year, coupon: annualCoupon, principal, presentValue: (annualCoupon + principal) / discountBase ** year };
  });
  return { price: rows.reduce((sum, row) => sum + row.presentValue, 0), rows };
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('bond-form');
  const results = document.getElementById('bond-results');
  const body = document.getElementById('bond-flows');
  const price = document.getElementById('bond-price');
  const total = document.getElementById('bond-total');
  const commentary = document.getElementById('bond-commentary');
  const error = document.getElementById('bond-error');
  const numbers = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const format = value => numbers.format(value);

  function render() {
    error.textContent = '';
    if (!form.reportValidity()) return;
    const fields = {
      par: form.elements.namedItem('par').valueAsNumber,
      coupon: form.elements.namedItem('coupon').valueAsNumber,
      yieldRate: form.elements.namedItem('yield').valueAsNumber,
      years: form.elements.namedItem('years').valueAsNumber,
    };
    let result;
    try {
      result = priceBond(fields);
    } catch (cause) {
      error.textContent = cause.message;
      results.hidden = true;
      return;
    }
    const list = document.createDocumentFragment();
    for (const row of result.rows) {
      const tr = document.createElement('tr');
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = String(row.year);
      tr.append(heading);
      for (const value of [row.coupon, row.principal, row.presentValue]) {
        const cell = document.createElement('td');
        cell.textContent = format(value);
        tr.append(cell);
      }
      list.append(tr);
    }
    body.replaceChildren(list);
    price.value = format(result.price);
    total.textContent = format(result.price);
    commentary.textContent = fields.yieldRate === fields.coupon ? 'At par: the yield matches the coupon rate.' :
      fields.yieldRate > fields.coupon ? 'Below par: buyers require more yield than the coupon rate.' :
        'Above par: the coupon rate is higher than the required yield.';
    results.hidden = false;
  }

  form.hidden = false;
  form.addEventListener('submit', event => { event.preventDefault(); render(); });
  form.addEventListener('input', () => {
    error.textContent = '';
    results.hidden = true;
  });
  render();
}
