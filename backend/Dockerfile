FROM ubuntu:20.04

# Install dependencies
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    gnupg \
    software-properties-common \
    build-essential \
    cmake \
    git \
    python3 \
    python3-pip \
    nodejs \
    npm \
    z3 \
    && rm -rf /var/lib/apt/lists/*

# Install LLVM and Clang
RUN wget -O - https://apt.llvm.org/llvm-snapshot.gpg.key | apt-key add - && \
    add-apt-repository "deb http://apt.llvm.org/focal/ llvm-toolchain-focal-14 main" && \
    apt-get update && apt-get install -y llvm-14 llvm-14-dev clang-14

# Install KLEE
RUN git clone https://github.com/klee/klee.git /tmp/klee && \
    cd /tmp/klee && \
    mkdir build && cd build && \
    cmake -DLLVM_CONFIG_BINARY=/usr/bin/llvm-config-14 .. && \
    make && make install && \
    cd / && rm -rf /tmp/klee

# Set environment
ENV PATH="/usr/local/bin:$PATH"
ENV LLVM_COMPILER=clang-14

# Set workdir
WORKDIR /app

# Copy package.json and install Node dependencies
COPY package*.json ./
RUN npm install

# Copy the rest
COPY . .

# Expose port
EXPOSE 5000

# Start
CMD ["npm", "start"]