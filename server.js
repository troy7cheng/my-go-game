const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// 托管静态文件
// 确保 index.html 和 server.js 在同一目录下
app.use(express.static(__dirname));

io.on('connection', (socket) => {
    console.log('新用户连接:', socket.id);

    // 监听：加入房间
    socket.on('joinGame', (roomId) => {
        // 获取房间内的现有连接数
        const room = io.sockets.adapter.rooms.get(roomId);
        const numClients = room ? room.size : 0;

        if (numClients === 0) {
            // 房间为空，创建房间，设为黑棋
            socket.join(roomId);
            socket.emit('init', { color: 1 }); 
            console.log(`用户 ${socket.id} 创建并加入房间 ${roomId} (执黑)`);
        } else if (numClients === 1) {
            // 房间有一人，加入房间，设为白棋
            socket.join(roomId);
            socket.emit('init', { color: 2 });
            // 通知房间内所有人（包括黑棋）游戏开始
            io.to(roomId).emit('gameStart');
            console.log(`用户 ${socket.id} 加入房间 ${roomId} (执白)`);
        } else {
            // 房间已满 (2人以上)
            socket.emit('full'); 
        }
    });

    // 监听：落子
    socket.on('move', (data) => {
        // data 包含: { roomId, x, y, color }
        // 将落子信息广播给房间内的其他人（即对手）
        // socket.to(roomId) 会发送给房间里除了自己以外的人
        socket.to(data.roomId).emit('remoteMove', data);
    });

    // 监听：通用动作 (如悔棋、停一手等，预留给未来扩展)
    socket.on('action', (data) => {
        socket.to(data.roomId).emit('remoteAction', data);
    });

    // 监听：断开连接
    socket.on('disconnect', () => {
        console.log('用户断开连接:', socket.id);
        // 这里可以添加逻辑：如果一方掉线，通知另一方
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`服务器运行中: http://localhost:${PORT}`);
});