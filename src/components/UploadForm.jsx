import React, { useEffect, useState } from 'react';
import { useToast } from '../hooks/useToast';
import { GALLERY_CATEGORIES as CATEGORIES } from '../constants';


const UploadForm = ({ defaultCategory = 'family-events' }) => {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [category, setCategory] = useState(defaultCategory);
  const toast = useToast();

  useEffect(() => setCategory(defaultCategory), [defaultCategory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const form = e.target;
    const mediaUrl = form.elements.mediaUrl.value;
    const title = form.elements.mediaTitle.value;
    const description = form.elements.mediaDescription.value;

    const type = mediaUrl.toLowerCase().includes('.mp4') ? 'video' : 'image';
    // Keep Dropbox's `rlkey` (required by new share links) and ask for the raw file.
    let formattedUrl = mediaUrl;
    try {
      const u = new URL(mediaUrl);
      u.searchParams.delete('dl');
      u.searchParams.set('raw', '1');
      formattedUrl = u.toString();
    } catch {
      /* not a parseable URL — send as typed */
    }

    try {
      const response = await fetch('/.netlify/functions/add-media', {
        method: 'POST',
        body: JSON.stringify({ type, url: formattedUrl, title, description, category }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.details || data.error || 'Failed to upload');

      toast('הפריט נוסף בהצלחה! הוא יופיע בגלריה לאחר הבנייה הבאה של האתר.');
      form.reset();
      setOpen(false);
    } catch (error) {
      console.error('Error details:', error);
      toast(`אירעה שגיאה בהעלאה: ${error.message}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`upload card ${open ? 'open' : ''}`}>
      <button
        type="button"
        className="upload-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="upload-panel"
      >
        <span className="upload-icon"><i className="fas fa-cloud-arrow-up" aria-hidden="true"></i></span>
        <span className="upload-heading">
          <strong>הוספת תמונות וסרטונים</strong>
          <small>מדביקים קישור מדרופבוקס, בוחרים קטגוריה — והפריט מצטרף לארכיון המשפחתי.</small>
        </span>
        <i className="fas fa-plus upload-plus" aria-hidden="true"></i>
      </button>

      <div id="upload-panel" className="upload-panel">
        <div className="upload-inner">
          <form onSubmit={handleSubmit} className="upload-form">
            <div className="field">
              <label htmlFor="mediaUrl">קישור לתמונה / סרטון (Dropbox)</label>
              <input type="url" className="input" name="mediaUrl" id="mediaUrl" required placeholder="https://www.dropbox.com/…" dir="ltr" />
              <small>חשוב: השתמשו בקישור שיתוף (Share link) מדרופבוקס.</small>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="mediaTitle">כותרת</label>
                <input type="text" className="input" name="mediaTitle" id="mediaTitle" required placeholder="למשל: לחיים של מוישי" />
              </div>
              <div className="field">
                <label htmlFor="mediaCategory">קטגוריה</label>
                <select className="input" name="mediaCategory" id="mediaCategory" required value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="mediaDescription">תיאור <span className="optional">(לא חובה)</span></label>
              <textarea className="input" name="mediaDescription" id="mediaDescription" rows="2"></textarea>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? (
                  <><i className="fas fa-spinner fa-spin" aria-hidden="true"></i> מעלה…</>
                ) : (
                  <><i className="fas fa-cloud-arrow-up" aria-hidden="true"></i> הוספה לגלריה</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UploadForm;
