"""Simulates many parties to check if the last player can still win in the final, while a good lead keeps its value.

WEIGHTS are the weights of the twelve scored games. base is the share that all players get. max_bet_last is the highest bet of the last three.
Run without arguments: python tools/points.py
"""
import random

WEIGHTS = [1.0] * 4 + [1.25] * 5 + [1.5] * 3


def run(n, base, max_bet_last, trials=30000, last_count=3, seed=4):
    random.seed(seed)
    wins, factors, spread = [0] * n, (2, 1, 1) if n >= 8 else (2, 1), 0
    for _ in range(trials):
        skill = [random.gauss(0, 1) for _ in range(n)]
        points, total = [0.0] * n, n * (n + 1) / 2
        for weight in WEIGHTS:
            pot = 100 * n * weight
            order = sorted(range(n), key=lambda i: -(skill[i] + random.gauss(0, 1.2)))
            for rank, i in enumerate(order):
                points[i] += pot * base / n + pot * (1 - base) * (n - rank) / total
        before = sorted(range(n), key=lambda i: -points[i])
        spread += points[before[0]] / points[before[-1]]
        payout = [0] * n
        for k, i in enumerate(sorted(range(n), key=lambda i: abs(random.gauss(0, 1 - .15 * skill[i])))):
            if k < len(factors):
                payout[i] = factors[k]
        final = []
        for i in range(n):
            rank = before.index(i)
            bet = .2 if rank == 0 else (max_bet_last if rank >= n - last_count else .4)
            final.append(points[i] * (1 - bet + bet * payout[i]))
        wins[before.index(max(range(n), key=lambda i: final[i]))] += 1
    return [round(x / trials * 100, 1) for x in wins], round(spread / trials, 2)


for n in (6, 8, 10):
    for base, bet in ((.4, .4), (.5, .4), (.6, .4), (.5, .6), (.6, .6), (.6, .7), (.6, .8)):
        if n == 6 and base > .4:
            continue
        wins, spread = run(n, base, bet)
        print(n, 'players, base share', base, 'bet of last three up to', bet, '| 1st', wins[0], '2nd', wins[1], '3rd', wins[2], 'last three', wins[-3:], '| first/last', spread)
wins, spread = run(6, .4, .6)
print('6 players with a 60 % bet', wins, spread)
