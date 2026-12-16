-- 允许新记录只写 Markdown 正文。已有记录在首次保存时逐篇转换。
ALTER TABLE notes MODIFY COLUMN title VARCHAR(200) NULL DEFAULT NULL;
