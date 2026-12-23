import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/FormError.jsx';
import { LoadState } from '../../components/LoadState.jsx';
import { WeekPicker } from '../../components/WeekPicker.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { mondayOf, today } from '../../week.js';

export default function ShoppingPage() {
  const [week, setWeek] = useState(() => mondayOf(today()));
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api(`/shopping-lists/${week}`), [week]);
  const { data, error, reload, setData } = useLoad(load);

  async function send(path, body) {
    setBusy(true);
    setActionError('');
    try {
      setData(await api(`/shopping-lists/${week}${path}`, { method: 'POST', body }));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const list = data?.list;
  const toBuy = list?.items.filter((item) => !item.purchased) ?? [];
  const bought = list?.items.filter((item) => item.purchased) ?? [];

  return (
    <main className="content">
      <div className="page-head">
        <h1>Shopping list</h1>
        <WeekPicker
          week={week}
          onChange={(next) => {
            setActionError('');
            setWeek(next);
          }}
        />
      </div>
      <FormError message={actionError} />
      {!data ? (
        <LoadState error={error} onRetry={reload} label="your list" />
      ) : (
        <>
          <div className="row">
            <Button disabled={busy} onClick={() => send('/generate')}>{list ? 'Update list' : 'Make list from plan'}</Button>
            <span className="muted">Adds up this week’s uncooked meals, minus what is in your pantry.</span>
          </div>
          {toBuy.length === 0 ? (
            <section className="empty-state">
              <h2>{list ? 'Nothing left to buy' : 'No list yet'}</h2>
              <p>
                {list ? 'Update the list after you change your plan or pantry.' : 'Plan some meals, then make your list.'}{' '}
                <Link to="/planner">Open the planner</Link>
              </p>
            </section>
          ) : (
            <ul className="days" aria-label="To buy">
              {toBuy.map((item) => <ShoppingItem key={item.id} item={item} busy={busy} onBuy={send} />)}
            </ul>
          )}
          {bought.length > 0 && (
            <section>
              <h2>Bought and in your pantry</h2>
              <ul>{bought.map((item) => <li key={item.id}>✓ {item.name}, {item.quantity} {item.unit}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}

function ShoppingItem({ item, busy, onBuy }) {
  const [expiryDate, setExpiryDate] = useState('');
  return (
    <li className="shop-item">
      <div>
        <strong>{item.name}</strong>
        <p>{item.quantity} {item.unit}</p>
      </div>
      <div className="row">
        <label>
          Expiry (optional){' '}
          <input
            type="date"
            aria-label={`Expiry date for ${item.name}`}
            value={expiryDate}
            onChange={(event) => setExpiryDate(event.target.value)}
          />
        </label>
        <Button disabled={busy} aria-label={`Bought ${item.name}`} onClick={() => onBuy(`/items/${item.id}/buy`, { expiryDate: expiryDate || null })}>
          Bought
        </Button>
      </div>
    </li>
  );
}
