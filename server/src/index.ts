import * as argon2 from 'argon2'
import { pool } from './db.js'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import express from "express";
import 'dotenv/config'
import session from 'express-session'

interface LoginUserRow extends RowDataPacket {
  id: number
  username: string
  password_hash: string
}

interface CurrentUserRow extends RowDataPacket {
  id: number
  username: string
  email: string
}

// MySQL 查询结果中，一条笔记记录在 TypeScript 里长什么样。
interface NoteDetailRow extends RowDataPacket {
  id: number
  title: string | null
  content: string
}

interface NoteListRow extends NoteDetailRow {
  folder_id: number | null
  is_favorite: number
  updated_at: Date
}

function toNoteDocument<Row extends NoteDetailRow>({ title, content, ...fields }: Row) {
  return {
    ...fields,
    content: title && content ? `${title}\n${content}` : title || content,
  }
}

const sessionSecret = process.env.SESSION_SECRET

if (!sessionSecret) {
  throw new Error('缺少 SESSION_SECRET 配置')
}

const app = express()
// 中间件（请求到达路由的过程中，先执行的一段函数）
// req.body属性
app.use(express.json())
// req.session 属性
app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      // 本地用 http 就可以了，省去了https 需要的证书配置
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
    }
  })
)

//注册路由
app.post('/api/auth/register', async (req, res) => {
  const { nickname, email, password } = req.body ?? {}

  if (
    typeof nickname !== 'string' ||
    typeof password !== 'string' ||
    typeof email !== 'string'
  ) {
    res.status(400).json({
      message: '昵称, 邮箱, 密码都应为字符串',
    })
    return
  }

  const trimmedNickname = nickname.trim()
  if (trimmedNickname.length < 2 || trimmedNickname.length > 20) {
    res.status(400).json({
      message: '昵称需要为 2～20 个字符',
    })
    return
  }

  const trimmedEmail = email.trim()
  const emailIsValid = /^[^\s@]+@[^\s@]+$/.test(trimmedEmail) && trimmedEmail.length <= 254
  if (!emailIsValid) {
    res.status(400).json({
      message: '邮箱格式不正确',
    })
    return
  }


  if (password.length < 6 || password.length > 20) {
    res.status(400).json({
      message: '密码需要为 6~20 个字符',
    })
    return
  }

  try {
    const passwordHash = await argon2.hash(password)
    await pool.execute(
      'insert into users (username, email, password_hash) values (?, ?, ?)',
      [trimmedNickname, trimmedEmail, passwordHash]
    )

    res.status(201).json({
      message: '注册成功'
    })
  } catch (err) {
    if (
      err instanceof Error &&
      'code' in err &&
      err.code === 'ER_DUP_ENTRY'
    ) {
      res.status(409).json({
        message: '该邮箱已注册',
      })
      return
    }

    res.status(500).json({
      message: '注册失败, 请稍后重试',
    })
  }
})

// 登录路由
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (
    typeof password !== 'string' ||
    typeof email !== 'string'
  ) {
    res.status(400).json({
      message: '邮箱, 密码都应为字符串',
    })
    return
  }

  const trimmedEmail = email.trim()
  const emailIsValid =
    /^[^\s@]+@[^\s@]+$/.test(trimmedEmail) &&
    trimmedEmail.length <= 254
  if (!emailIsValid) {
    res.status(400).json({
      message: '邮箱格式错误',
    })
    return
  }
  if (password.length === 0) {
    res.status(400).json({
      message: '密码不能为空',
    })
    return
  }

  try {
    const [users] = await pool.execute<LoginUserRow[]>(
      'select id, username, password_hash from users where email = ?',
      [trimmedEmail]
    )

    if (users.length === 0) {
      res.status(401).json({
        message: '邮箱或密码错误'
      })
      return
    }

    const user = users[0]
    const passwordMatches = await argon2.verify(
      user.password_hash,
      password
    )
    if (!passwordMatches) {
      res.status(401).json({
        message: '邮箱或密码错误'
      })
      return
    }

    await new Promise<void>((resolve, reject) => {
      req.session.regenerate((error) => {
        if (error) {
          reject(error)
          return
        }

        resolve()
      })
    })

    // user 是登录时根据邮箱查询到的用户对象，id是注册时自增的
    req.session.userId = user.id
    // express-session 通常会在响应结束时自动保存修改过的会话。这里主动调用 save()，是为了确认保存成功后，再告诉前端登录成功。
    await new Promise<void>((resolve, reject) => {
      req.session.save(error => {
        if (error) {
          reject(error)
          return
        }

        resolve()
      })
    })

    res.status(200).json({
      message: '登录成功'
    })
  } catch (err) {
    res.status(500).json({
      message: '登录失败, 请稍后重试'
    })
  }
})

app.post('/api/auth/logout', (req, res) => {
  // 销毁服务端的 session,销毁之后调 callback，处理结果
  req.session.destroy((error) => {
    if (error) {
      res.status(500).json({
        message: '退出登录失败, 请稍后重试',
      })
      return
    }

    res.clearCookie('connect.sid', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
    })

    res.status(200).json({
      message: '退出登录成功',
    })
  })
})

app.get('/api/auth/me', async (req, res) => {
  try {
    const userId = req.session.userId
    if (!userId) {
      res.status(401).json({
        message: '尚未登录',
      })
      return
    }
    const [users] = await pool.execute<CurrentUserRow[]>(
      'select id, username, email from users where id = ?',
      [userId]
    )

    if (users.length === 0) {
      res.status(401).json({
        message: '登录已失效, 请重新登录'
      })
      return
    }

    res.status(200).json({
      user: users[0]
    })
  } catch (err) {
    res.status(500).json({
      message: '获取用户信息失败',
    })
  }
})

// 通过用户 id 读取全部笔记
app.get('/api/notes', async (req, res) => {
  const userId = req.session.userId
  if (!userId) {
    res.status(401).json({
      message: '尚未登录',
    })
    return
  }

  try {
    const [notes] = await pool.execute<NoteListRow[]>(
      `SELECT id, title, content, folder_id, is_favorite, updated_at
      FROM notes
      WHERE user_id = ?
      ORDER BY updated_at DESC, id DESC`,
      [userId]
    )
    res.status(200).json({
      notes: notes.map(toNoteDocument),
    })
  } catch (err) {
    res.status(500).json({
      message: '获取笔记失败，请稍后重试',
    })
  }
})

//新建笔记
// 增
app.post('/api/notes', async (req, res) => {
  const userId = req.session.userId
  if (!userId) {
    res.status(401).json({
      message: '尚未登录',
    })
    return
  }

  const { title, content } = req.body ?? {}
  if (title !== undefined || typeof content !== 'string') {
    res.status(400).json({
      message: '请提交 Markdown 正文字符串',
    })
    return
  }
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO notes (user_id, content) VALUES (?, ?)',
      [userId, content]
    )
    res.status(201).json({
      id: result.insertId,
      message: '笔记创建成功',
    })
  } catch (err) {
    res.status(500).json({
      message: '笔记创建失败，请稍后重试',
    })
  }
})

// 通过 id 读取笔记
// 查
app.get('/api/notes/:id', async (req, res) => {
  const userId = req.session.userId
  if (!userId) return res.status(401).json({
    message: '尚未登录'
  })
  // 笔记 id 在前端通过param参数传递进来
  const rawId = req.params.id

  if (!/^[1-9][0-9]*$/.test(rawId)) {
    res.status(400).json({ message: '笔记编号必须是正整数' })
    return
  }

  const noteId = Number(rawId)

  // 检查编号是否超过notes.id的上限2 的 31 次方-1 (上限来自MySQL)
  if (noteId > 2147483647) {
    res.status(400).json({
      message: '笔记编号超过上限',
    })
    return
  }

  try {
    // rows 是结果数组，[{}]，不管能查到几篇内容，都是用数组包起来的，因此要用下标取
    const [rows] = await pool.execute<NoteDetailRow[]>(`SELECT id, title, content
FROM notes
WHERE id = ? AND user_id = ?`,
      [noteId, userId]
    )

    const note = rows[0]
    if (note) {
      res.status(200).json({
        message: '笔记查询成功',
        note: toNoteDocument(note),
      })
    } else {
      res.status(404).json({
        message: '笔记不存在',
      })
    }
  } catch (err) {
    res.status(500).json({
      message: '获取笔记详情失败，请稍后重试',
    })
  }
})

// 改
app.patch('/api/notes/:id', async (req, res) => {
  const userId = req.session.userId

  if (!userId) return res.status(401).json({
    message: '尚未登录'
  })

  if (!/^[1-9][0-9]*$/.test(req.params.id)) {
    res.status(400).json({ message: '笔记编号必须是正整数' })
    return
  }

  const noteId = Number(req.params.id)

  if (noteId > 2147483647) {
    res.status(400).json({
      message: '笔记编号超过上限',
    })
    return
  }

  const { title, content } = req.body ?? {}

  if (title !== undefined || typeof content !== 'string') {
    res.status(400).json({
      message: '请提交 Markdown 正文字符串',
    })
    return
  }

  try {
    // 同时写入完整正文并清除旧标题，让后续读取直接使用正文。
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE notes SET content = ?, title = NULL WHERE id = ? AND user_id = ?',
      [content, noteId, userId],
    )

    if (result.affectedRows === 0) {
      res.status(404).json({
        message: '笔记不存在',
      })
      return
    }

    res.status(200).json({
      message: '笔记已保存',
    })
  } catch (err) {
    res.status(500).json({
      message: '笔记保存失败，请重试'
    })
  }
})

app.use((req, res) => {
  res.status(404).json({
    message: '接口不存在',
  })
})

app.listen(3000, () => {
  console.log('服务已启动');
})
