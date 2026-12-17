CREATE TABLE daily_stats(stat_day date primary key, txt bigint default 0, img bigint default 0, single_use bigint default 0, picked bigint default 0, delay_sec bigint default 0, expired bigint default 0);
CREATE TRIGGER ph_txt_sent AFTER INSERT ON transfers FOR EACH ROW
 INSERT INTO daily_stats(stat_day,txt,single_use)
 SELECT DATE(TIMESTAMPADD(SECOND,UNIX_TIMESTAMP(NEW.expires_at)-600+28800,'1970-01-01')),1,NEW.once_flag FROM DUAL WHERE TRUE
 ON DUPLICATE KEY UPDATE txt=txt+VALUES(txt),single_use=single_use+VALUES(single_use);
CREATE TRIGGER ph_txt_picked AFTER UPDATE ON transfers FOR EACH ROW
 INSERT INTO daily_stats(stat_day,picked,delay_sec)
 SELECT DATE(TIMESTAMPADD(SECOND,UNIX_TIMESTAMP(NEW.expires_at)-600+28800,'1970-01-01')),1,GREATEST(0,600+UNIX_TIMESTAMP(NEW.opened_at)-UNIX_TIMESTAMP(NEW.expires_at)) FROM DUAL WHERE OLD.opened_at IS NULL AND NEW.opened_at IS NOT NULL
 ON DUPLICATE KEY UPDATE picked=picked+VALUES(picked),delay_sec=delay_sec+VALUES(delay_sec);
CREATE TRIGGER ph_txt_expired AFTER DELETE ON transfers FOR EACH ROW
 INSERT INTO daily_stats(stat_day,expired)
 SELECT DATE(TIMESTAMPADD(SECOND,UNIX_TIMESTAMP(OLD.expires_at)-600+28800,'1970-01-01')),1 FROM DUAL WHERE OLD.opened_at IS NULL AND OLD.deleted_at IS NULL AND OLD.expires_at<=NOW()
 ON DUPLICATE KEY UPDATE expired=expired+VALUES(expired);
CREATE TRIGGER ph_img_sent AFTER UPDATE ON image_transfers FOR EACH ROW
 INSERT INTO daily_stats(stat_day,img,single_use)
 SELECT DATE(TIMESTAMPADD(SECOND,UNIX_TIMESTAMP(NEW.expires_at)-600+28800,'1970-01-01')),1,NEW.once_flag FROM DUAL WHERE OLD.state='PENDING' AND NEW.state='READY'
 ON DUPLICATE KEY UPDATE img=img+VALUES(img),single_use=single_use+VALUES(single_use);
CREATE TRIGGER ph_img_picked AFTER UPDATE ON image_transfers FOR EACH ROW
 INSERT INTO daily_stats(stat_day,picked,delay_sec)
 SELECT DATE(TIMESTAMPADD(SECOND,UNIX_TIMESTAMP(NEW.expires_at)-600+28800,'1970-01-01')),1,GREATEST(0,600+UNIX_TIMESTAMP(NEW.opened_at)-UNIX_TIMESTAMP(NEW.expires_at)) FROM DUAL WHERE OLD.opened_at IS NULL AND NEW.opened_at IS NOT NULL
 ON DUPLICATE KEY UPDATE picked=picked+VALUES(picked),delay_sec=delay_sec+VALUES(delay_sec);
CREATE TRIGGER ph_img_expired AFTER DELETE ON image_transfers FOR EACH ROW
 INSERT INTO daily_stats(stat_day,expired)
 SELECT DATE(TIMESTAMPADD(SECOND,UNIX_TIMESTAMP(OLD.expires_at)-600+28800,'1970-01-01')),1 FROM DUAL WHERE OLD.opened_at IS NULL AND OLD.deleted_at IS NULL AND OLD.expires_at<=NOW() AND OLD.state='READY'
 ON DUPLICATE KEY UPDATE expired=expired+VALUES(expired);
