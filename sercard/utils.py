from decimal import Decimal


def mask_name(name: str) -> str:
    """Carlos Barragan -> Car** Barr*****"""
    parts = name.split()
    masked = []
    for part in parts:
        if len(part) <= 3:
            masked.append(part)
        else:
            masked.append(part[:3] + '*' * (len(part) - 3))
    return ' '.join(masked)


def cop_to_usd(amount: Decimal, rate: Decimal) -> Decimal:
    """Convierte COP a USD usando la tasa cop_per_usd."""
    return (amount / rate).quantize(Decimal('0.01'))


def usd_to_cop(amount: Decimal, rate: Decimal) -> Decimal:
    """Convierte USD a COP usando la tasa cop_per_usd."""
    return (amount * rate).quantize(Decimal('0.01'))


def convert_amount(amount: Decimal, from_currency: str, to_currency: str, rate: Decimal) -> Decimal:
    if from_currency == to_currency:
        return amount
    if from_currency == 'COP' and to_currency == 'USD':
        return cop_to_usd(amount, rate)
    if from_currency == 'USD' and to_currency == 'COP':
        return usd_to_cop(amount, rate)
    return amount


# Límites de transferencia en COP; para USD se convierten en el serializer
TRANSFER_MIN_COP = Decimal('1000')
TRANSFER_MAX_COP = Decimal('5000000')
DEPOSIT_MAX_COP = Decimal('10000000')
